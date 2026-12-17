const assert = require("node:assert/strict");
const fs = require("node:fs");
const { PGlite } = require("@electric-sql/pglite");

async function main() {
  const db = new PGlite();
  const alice = "11111111-1111-4111-8111-111111111111";
  const bob = "22222222-2222-4222-8222-222222222222";
  try {
    await db.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create role service_role nologin bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create function auth.jwt() returns jsonb language sql stable as
        $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
      grant usage on schema auth to authenticated;
      insert into auth.users values ('${alice}'), ('${bob}');
    `);
    await db.exec(fs.readFileSync("supabase/migrations/20261105052119_journey_records.sql", "utf8"));
    await db.exec(fs.readFileSync("supabase/migrations/20261105145141_username_accounts.sql", "utf8"));
    await db.exec(fs.readFileSync("supabase/migrations/20261115091320_product_review_requests.sql", "utf8"));
    const asUser = async (id) => {
      await db.exec("reset role; set role authenticated;");
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
    };
    const save = async (id, entries) => (await db.query(
      "select public.sync_journey_records($1::uuid, $2::jsonb) as records", [id, JSON.stringify(entries)],
    )).rows[0].records;
    const requestReview = (name, url = null) => db.query(
      "insert into public.product_review_requests(product_name,category,source_url) values ($1,'serum',$2)", [name, url],
    );
    const readRequests = () => db.query("select product_name,category,status,requested_at from public.product_review_requests");
    await asUser(alice);
    await requestReview("예시 수분 세럼", "https://brand.example/ingredients");
    await assert.rejects(requestReview("예시-수분세럼"), { code: "23505" });
    await assert.rejects(requestReview("에러 링크 세럼", "http://brand.example/ingredients"), { code: "23514" });
    await assert.rejects(db.query("update public.product_review_requests set status = 'published'"), { code: "42501" });
    await assert.rejects(db.query("select user_id, source_url from public.product_review_requests"), { code: "42501" });
    await assert.rejects(db.query("insert into public.product_review_requests(product_name,category,status) values ('예시','serum','insufficient')"), { code: "42501" });
    for (const name of ["테스트 세럼1", "테스트 세럼2", "테스트 세럼3", "테스트 세럼4"]) await requestReview(name);
    await assert.rejects(requestReview("초과 세럼"), { code: "P0001", message: "product_review_request_limit" });
    assert.equal((await readRequests()).rows.length, 5);
    await asUser(bob);
    assert.equal((await readRequests()).rows.length, 0);
    await requestReview("예시 수분 세럼");
    await db.exec("reset role; set role anon;");
    await assert.rejects(requestReview("비회원 요청"), { code: "42501" });
    await assert.rejects(readRequests(), { code: "42501" });
    await db.exec("reset role; set role service_role;");
    await db.query("update public.product_review_requests set status='published', catalog_id=2 where user_id=$1 and product_name=$2", [alice, "예시 수분 세럼"]);
    await asUser(alice);
    assert.equal((await readRequests()).rows.find(row => row.product_name === "예시 수분 세럼").status, "published");
    const record = { id: "feedback-main", type: "feedback", savedAt: "2026-10-12T00:00:00Z", outcome: { dryness: 5 } };
    const entry = { record_id: record.id, expected_revision: 0, payload: record };
    await asUser(alice);
    assert.equal((await save(alice, [entry]))[0].revision, 1);
    assert.equal((await save(alice, [entry]))[0].revision, 1, "retry is idempotent");
    const changed = { ...entry, expected_revision: 1, payload: { ...record, outcome: { dryness: 3 } } };
    assert.equal((await save(alice, [changed]))[0].revision, 2);
    await assert.rejects(save(alice, [{ ...changed, payload: record }]), { code: "40001" });
    assert.equal((await db.query("select payload from public.journey_records")).rows[0].payload.outcome.dryness, 3);
    const fresh = { record_id: "a-new", expected_revision: 0, payload: { id: "a-new", type: "initial_survey" } };
    await assert.rejects(save(alice, [fresh, { ...changed, payload: record }]), { code: "40001" });
    assert.equal((await db.query("select count(*)::integer as count from public.journey_records")).rows[0].count, 1, "conflicting batch rolls back all writes");
    await assert.rejects(save(alice, [{ record_id: "bad", expected_revision: 0, payload: { id: null, type: "feedback" } }]), { code: "23514" });
    const concern = { id: "concern-check", type: "feedback", source: "concern_check", assessmentOnly: true, journeyId: "journey-one",
      concernTracking: { version: "concern-tracking-v1", sourceRecordId: "survey-one", entries: [
        { shape: "red", area: "chin", metric: "new_bumps_7d", value: "one_two" },
      ] },
    };
    assert.equal((await save(alice, [{ record_id: concern.id, expected_revision: 0, payload: concern }]))[0].revision, 1);
    assert.deepEqual((await db.query("select payload from public.journey_records where record_id = $1", [concern.id])).rows[0].payload, concern);
    await asUser(bob);
    assert.equal((await db.query("select * from public.journey_records")).rows.length, 0, "other user's records are invisible");
    await assert.rejects(save(alice, [fresh]), { code: "42501" }, "owner mismatch is rejected");
    await assert.rejects(db.query("insert into public.journey_records(user_id,record_id,payload) values ($1,$2,$3::jsonb)", [alice, record.id, JSON.stringify(record)]), { code: "42501" });
    assert.equal((await save(bob, [entry]))[0].revision, 1, "same record ID remains account scoped");
    await db.exec("reset role; set role anon;");
    await assert.rejects(db.query("select * from public.journey_records"), { code: "42501" });
    await assert.rejects(save(alice, [entry]), { code: "42501" });
    await assert.rejects(db.query("select public.username_account_lookup('test_user')"), { code: "42501" });
    await asUser(alice);
    await assert.rejects(db.query("select * from dearsince_private.username_accounts"), { code: "42501" });
    await assert.rejects(db.query("select public.register_username('test_user',$1,$2)", [alice, "a".repeat(64)]), { code: "42501" });
    await db.exec("reset role; set role service_role;");
    const a = "a".repeat(64), b = "b".repeat(64), c = "c".repeat(64);
    assert.equal((await db.query("select public.register_username('test_user',$1,$2) as ok", [alice,a])).rows[0].ok, true);
    assert.equal((await db.query("select public.register_username('test_user',$1,$2) as ok", [bob,b])).rows[0].ok, false, "username uniqueness");
    assert.equal((await db.query("select public.register_username('another_user',$1,$2) as ok", [alice,b])).rows[0].ok, false, "one username per account");
    assert.equal((await db.query("select public.consume_username_recovery('test_user',$1,$2) as owner", [a,b])).rows[0].owner, alice);
    assert.equal((await db.query("select public.consume_username_recovery('test_user',$1,$2) as owner", [a,c])).rows[0].owner, null, "recovery code is single use");
    assert.equal((await db.query("select public.restore_username_recovery($1,$2,$3) as ok", [alice,c,a])).rows[0].ok, false, "stale compensation cannot overwrite newer recovery state");
    assert.equal((await db.query("select public.restore_username_recovery($1,$2,$3) as ok", [alice,b,a])).rows[0].ok, true);
    for (const expected of [true,true,false]) assert.equal((await db.query("select public.username_auth_limit('qa-bucket',2,60) as ok")).rows[0].ok, expected);
    await db.exec("update dearsince_private.username_rate_limits set resets_at=now()-interval '1 second' where bucket='qa-bucket'");
    assert.equal((await db.query("select public.username_auth_limit('qa-bucket',2,60) as ok")).rows[0].ok, true);
    await db.exec("reset role;");
    await db.exec(fs.readFileSync("supabase/migrations/20261202043920_product_experience_pilot.sql", "utf8"));
    const saveExperience = (id, route, light, moist, consent = "aestura-experience-v2", tightness = null, dry = null, oil = null, measurement = null) => db.query(
      "select public.save_aestura_experience($1::uuid, $2, $3::smallint, $4::smallint, $5::smallint, $6::smallint, $7::smallint, $8, $9)",
      [id, route, light, moist, tightness, dry, oil, measurement, consent],
    );
    await asUser(alice);
    await saveExperience(alice, "official_link", 1, null);
    await saveExperience(alice, "official_link", -1, 1);
    await assert.rejects(saveExperience(alice, "official_link", null, null), { code: "23514" });
    await assert.rejects(saveExperience(alice, "other", 1, 1, "not-consented"), { code: "23514" });
    await assert.rejects(saveExperience(bob, "official_link", 1, 1), { code: "42501" });
    await assert.rejects(db.query("select * from public.aestura_experience_pilot_summary"), { code: "42501" });
    await asUser(bob);
    assert.equal((await db.query("select * from public.aestura_experience_pilot")).rows.length, 0);
    await assert.rejects(saveExperience(bob, "coupang", null, null, undefined, 1, 0, 6), { code: "23514" });
    await saveExperience(bob, "coupang", null, null, undefined, 1, 0, 6, "adaptive-skin-axes-v3");
    await db.exec("reset role; set role anon;");
    await assert.rejects(saveExperience(bob, "other", 1, 1), { code: "42501" });
    await db.exec("reset role; set role service_role;");
    const cohorts = (await db.query("select * from public.aestura_experience_pilot_summary where not profile_breakdown order by purchase_source desc")).rows;
    assert.equal(cohorts.length, 2);
    assert.equal(Number(cohorts[0].respondent_accounts), 1, "repeat responses update the original account response");
    assert.equal(Number(cohorts[0].lightweight_negative), 1);
    assert.equal(Number(cohorts[0].moisturizing_feel_positive), 1);
    assert.equal(cohorts[0].verified_formula_version, null, "the linked official product does not assert the shipped formula");
    const profile = (await db.query("select * from public.aestura_experience_pilot_summary where profile_breakdown and purchase_source = 'coupang'")).rows[0];
    assert.equal(profile.dryness, 0, "recorded zero is different from unknown");
    assert.equal(profile.oiliness, 6);
    assert.equal(profile.skin_measurement_version, "adaptive-skin-axes-v3");
    assert.equal(Number(profile.felt_tightness), 1);
    await asUser(alice);
    assert.equal((await db.query("delete from public.aestura_experience_pilot where user_id = $1 returning user_id", [bob])).rows.length, 0);
    assert.equal((await db.query("delete from public.aestura_experience_pilot where user_id = $1 returning user_id", [alice])).rows.length, 1);
    await db.exec("reset role; set role service_role;");
    assert.deepEqual((await db.query("select purchase_source from public.aestura_experience_pilot_summary where not profile_breakdown")).rows, [{ purchase_source: "coupang" }]);

    await db.exec("reset role;");
    await db.exec(fs.readFileSync("supabase/migrations/20261202052435_recheck_product_experiences.sql", "utf8"));
    const saveProducts = (id, responses, consent = "product-experience-v1") => db.query(
      "select public.save_product_experiences($1::uuid, $2::jsonb, 0::smallint, 6::smallint, 'adaptive-skin-axes-v3', $3)",
      [id, JSON.stringify(responses), consent],
    );
    const withdrawProducts = id => db.query("select public.withdraw_product_experiences($1::uuid)", [id]);
    const readProducts = () => db.query("select * from public.recheck_product_experiences order by product_id, volume");
    const cleanser = { product_id: "56", volume: "150ml", category: "cleanser", purchase_source: "coupang", tightness: 1 };
    const cream = { product_id: "lookup:somebrand:100", volume: "50ml", category: "moisturizer", purchase_source: "official_link",
      lightweight: -1, catalog_formula_checked_at: "2026-12-02T00:00:00Z" };
    await asUser(alice);
    await saveProducts(alice, [cleanser, cream]);
    await saveProducts(alice, [{ ...cleanser, tightness: -1 }, { ...cleanser, volume: "60ml" }]);
    await assert.rejects(saveProducts(alice, [{ ...cream, volume: "30ml" }, { ...cream, tightness: 1 }]), { code: "23514" });
    await assert.rejects(saveProducts(alice, [{ ...cleanser, product_id: "manual:my-product" }]), { code: "23514" });
    await assert.rejects(saveProducts(alice, [cleanser], "not-consented"), { code: "23514" });
    await assert.rejects(saveProducts(bob, [cleanser]), { code: "42501" });
    await assert.rejects(withdrawProducts(bob), { code: "42501" });
    await assert.rejects(db.query("select * from public.recheck_product_experience_summary"), { code: "42501" });
    const ownProducts = (await readProducts()).rows;
    assert.deepEqual(ownProducts.map(row => [row.product_id, row.volume, row.tightness]), [
      ["56", "150ml", -1], ["56", "60ml", 1], ["lookup:somebrand:100", "50ml", null],
    ], "batch failures leave prior rows intact, and corrections only replace the same product and volume");
    await asUser(bob);
    assert.equal((await readProducts()).rows.length, 0);
    await db.query("select set_config('request.jwt.claims', $1, false)", ['{"is_anonymous":true}']);
    await assert.rejects(saveProducts(bob, [cleanser]), { code: "42501" });
    await assert.rejects(withdrawProducts(bob), { code: "42501" });
    await db.query("select set_config('request.jwt.claims', '{}', false)");
    await saveProducts(bob, [cleanser, { ...cream, volume: null, catalog_formula_checked_at: null }]);
    await db.exec("reset role; set role anon;");
    await assert.rejects(saveProducts(alice, [cleanser]), { code: "42501" });
    await db.exec("reset role; set role service_role;");
    const summaries = (await db.query("select * from public.recheck_product_experience_summary where profile_breakdown")).rows;
    const shared = summaries.find(row => row.product_id === "56" && row.volume === "150ml");
    assert.equal(Number(shared.respondent_accounts), 2);
    assert.equal(Number(shared.felt_tightness), 1);
    assert.equal(Number(shared.no_tightness), 1);
    assert.equal(shared.dryness, 0);
    assert.equal(shared.verified_formula_version, null);
    assert.ok(summaries.some(row => row.product_id === cream.product_id && row.volume === null && row.catalog_formula_checked_at === null));
    assert.ok(summaries.some(row => row.product_id === cream.product_id && row.volume === cream.volume && row.catalog_formula_checked_at));
    await asUser(bob);
    await withdrawProducts(bob);
    assert.equal((await readProducts()).rows.length, 0);
    assert.equal((await db.query("select * from public.aestura_experience_pilot")).rows.length, 0);
    await asUser(alice);
    assert.equal((await readProducts()).rows.length, 3);

    // Isolated PGlite fixtures only: no test responses enter production.
    await db.exec("reset role;");
    await db.exec(fs.readFileSync("supabase/migrations/20261204083611_product_experience_fit_v2.sql","utf8"));
    const fitProduct={...cream,product_id:"lookup:fixture:99",catalog_formula_hash:"f".repeat(64),lightweight:1,moisturizing_feel:1};
    const saveV2=(id,product)=>db.query("select public.save_product_experiences_v2($1::uuid,$2::jsonb,8::smallint,2::smallint,'adaptive-skin-axes-v3')",[id,JSON.stringify([product])]);
    const refreshFit=()=>db.query("select dearsince_private.refresh_product_experience_fit()");
    await asUser(alice);
    await assert.rejects(saveV2(bob,fitProduct),{code:"42501"});
    await assert.rejects(saveV2(alice,{...fitProduct,catalog_formula_hash:"invalid"}),{code:"22023"});
    await saveV2(alice,fitProduct);
    assert.equal((await db.query("select catalog_formula_hash from public.recheck_product_experiences where product_id='lookup:fixture:99'")).rows[0].catalog_formula_hash,fitProduct.catalog_formula_hash);
    await assert.rejects(refreshFit(),{code:"42501"});
    await db.exec("reset role;");
    // 18 more v2 accounts (19 total) plus a v1 response: must not publish.
    const fixtureId=i=>"33333333-3333-4333-8333-"+String(i).padStart(12,"0");
    const seedFit=async(i,consent)=>{
      const uid=fixtureId(i);
      await db.query("insert into auth.users(id) values ($1::uuid)",[uid]);
      await db.query("insert into public.recheck_product_experiences(user_id,product_id,volume,category,catalog_formula_checked_at,catalog_formula_hash,purchase_source,lightweight,moisturizing_feel,dryness,oiliness,skin_measurement_version,consent_version) values ($1::uuid,$2,$3,$4,$5::timestamptz,$6,'official_link',1,1,8,2,'adaptive-skin-axes-v3',$7)",[uid,fitProduct.product_id,fitProduct.volume,fitProduct.category,fitProduct.catalog_formula_checked_at,fitProduct.catalog_formula_hash,consent]);
    };
    for(let i=1;i<=18;i++)await seedFit(i,"product-experience-v2");
    await seedFit(19,"product-experience-v1");
    await refreshFit();
    assert.equal((await db.query("select * from public.product_experience_fit")).rows.length,0);
    await seedFit(20,"product-experience-v2");
    await refreshFit();
    await db.exec("set role anon;");
    const fitRows=(await db.query("select * from public.product_experience_fit")).rows;
    assert.equal(fitRows.length,1);
    assert.equal(fitRows[0].skin_band,"dry");
    assert.equal(fitRows[0].moisture_signal,1);
    assert.equal(fitRows[0].light_signal,1);
    assert.ok(!Object.hasOwn(fitRows[0],"user_id")&&!Object.hasOwn(fitRows[0],"respondent_accounts"));
    await assert.rejects(db.query("select * from public.recheck_product_experiences"),{code:"42501"});
    await assert.rejects(db.query("update public.product_experience_fit set moisture_signal=0"),{code:"42501"});
    await asUser(alice);
    await withdrawProducts(alice);
    await db.exec("reset role;");
    await refreshFit();
    assert.equal((await db.query("select * from public.product_experience_fit")).rows.length,0,"withdrawal removes cohort when sample falls below 20");

    await db.exec(fs.readFileSync("supabase/migrations/20261205123100_listed_product_experience_ids.sql","utf8"));
    const listedFit={...fitProduct,product_id:"listed:4a1746fcbf0c2a0dbbe98e18"};
    const readListedFit=()=>db.query("select * from public.product_experience_fit where product_id=$1",[listedFit.product_id]);
    await asUser(alice);
    await assert.rejects(saveV2(alice,{...listedFit,product_id:"listed:invalid"}),{code:"23514"});
    await assert.rejects(saveV2(bob,listedFit),{code:"42501"});
    await saveV2(alice,{...listedFit,catalog_formula_hash:null,catalog_formula_checked_at:null});
    await db.exec("reset role");
    await refreshFit();
    assert.equal((await readListedFit()).rows.length,0);
    for(let i=1;i<=19;i++){
      await asUser(fixtureId(i));
      await saveV2(fixtureId(i),listedFit);
    }
    await asUser(fixtureId(1));
    await saveV2(fixtureId(1),listedFit);
    await db.exec("reset role");
    await refreshFit();
    assert.equal((await readListedFit()).rows.length,0,"19 distinct consented accounts; repeat submission does not count");
    await asUser(alice);
    await saveV2(alice,listedFit);
    await db.exec("reset role");
    await refreshFit();
    assert.equal((await readListedFit()).rows.length,1);
    assert.equal((await readListedFit()).rows[0].moisture_signal,1);
    await asUser(alice);
    await withdrawProducts(alice);
    await db.exec("reset role");
    await refreshFit();
    assert.equal((await readListedFit()).rows.length,0);
    await db.query("delete from public.recheck_product_experiences where product_id=$1",[listedFit.product_id]);

    // Supersedes #962 coverage-only draft: isolated PGlite, no production migration.
    await db.exec(fs.readFileSync("scripts/sql-drafts/product-experience-coverage.sql","utf8"));
    const coverageProduct={...listedFit,product_id:"listed:4a1746fcbf0c2a0dbbe98e19"};
    const readPrivate=async()=> (await db.query("select m,l,t,dearsince_private.experience_metric_state(m,ma) as ms,dearsince_private.experience_metric_state(t,ta) as ts from dearsince_private.product_experience_metric_counts where product_id=$1",[coverageProduct.product_id])).rows[0];
    const readCoverage=async()=> (await db.query("select * from public.product_experience_fit where product_id=$1",[coverageProduct.product_id])).rows;
    for(let i=1;i<=19;i++){
      await asUser(fixtureId(i));
      await saveV2(fixtureId(i),{...coverageProduct,moisturizing_feel:0,lightweight:1,tightness:null});
    }
    await db.exec("reset role;");
    assert.equal((await readPrivate()).ms,"insufficient");
    assert.equal((await readPrivate()).ts,"unmeasured");
    assert.equal(Number((await readPrivate()).m),19);
    await refreshFit();
    assert.equal((await readCoverage()).length,0);
    await asUser(alice);
    await saveV2(alice,{...coverageProduct,moisturizing_feel:0,lightweight:null,tightness:null});
    await db.exec("reset role;");
    await refreshFit();
    assert.equal((await readPrivate()).ms,"neutral");
    assert.equal(Number((await readPrivate()).m),20);
    assert.equal(Number((await readPrivate()).l),19);
    await db.exec("set role anon;");
    let coverage=(await readCoverage())[0];
    assert.equal(coverage.moisture_signal,0);
    assert.equal(coverage.moisture_covered,true);
    assert.equal(coverage.light_signal,0);
    assert.equal(coverage.light_covered,null);
    assert.equal(coverage.rinse_covered,null);
    assert.ok(!Object.hasOwn(coverage,"m")&&!Object.hasOwn(coverage,"user_id"));
    await assert.rejects(readPrivate(),{code:"42501"});
    await assert.rejects(db.query("update public.product_experience_fit set light_covered=true"),{code:"42501"});
    await db.exec("reset role;");
    await asUser(alice);
    await saveV2(alice,{...coverageProduct,moisturizing_feel:0,lightweight:1,tightness:null});
    await db.exec("reset role;");
    await refreshFit();
    assert.equal(Number((await readPrivate()).m),20);
    coverage=(await readCoverage())[0];
    assert.equal(coverage.light_covered,true);
    assert.equal(coverage.light_signal,1);
    await asUser(alice);
    await withdrawProducts(alice);
    await db.exec("reset role;");
    await refreshFit();
    assert.equal(Number((await readPrivate()).m),19);
    assert.equal((await readCoverage()).length,0);
    await db.query("delete from public.recheck_product_experiences where product_id=$1",[coverageProduct.product_id]);

    const fixtureNow = Date.now();
    const daysAgo = days => new Date(fixtureNow - days * 86400000).toISOString();
    const pilot = (id, analysisConsent) => ({
      id, type: "feedback", source: "moisturizer_observation", assessmentOnly: true,
      moisturizerObservation: { protocol: "cheek-tightness-v1", productId: 68, formulaVerifiedAt: "2026-11-09",
        choice: "keep", startedAt: daysAgo(30), baselineDays: 5, analysisConsent,
        followUp: { days: 2, used: "existing", frequency: "daily", otherChanges: "no", reaction: "none", recordedAt: daysAgo(16) },
      },
    });
    const allowed = pilot("pilot-opt-in", { version: "moisturizer-internal-analysis-v1", grantedAt: daysAgo(30) });
    const privateOnly = pilot("pilot-opt-out", null);
    await asUser(alice);
    for (const payload of [allowed, privateOnly]) await save(alice, [{ record_id: payload.id, expected_revision: 0, payload }]);
    await asUser(bob);
    assert.equal((await db.query("select * from public.journey_records where record_id = $1", [allowed.id])).rows.length, 0);
    await db.exec("reset role;");
    const report = fs.readFileSync("scripts/moisturizer-observation-report.sql", "utf8");
    const [aggregate] = (await db.query(report)).rows;
    assert.equal(Number(aggregate.enrolled), 1, "personal records without consent never count");
    assert.equal(Number(aggregate.checked_in_window), 1);
    assert.equal(Number(aggregate.mean_fewer_symptom_days), 3);
    await asUser(alice);
    await save(alice, [{ record_id: allowed.id, expected_revision: 1, payload: { ...allowed,
      moisturizerObservation: { ...allowed.moisturizerObservation, analysisConsent: null },
    } }]);
    await db.exec("reset role;");
    assert.equal((await db.query(report)).rows.length, 0, "withdrawal removes the record from future reports");
    const modern = (id, protocol, extra = {}) => ({
      id, type: "feedback", source: "skin_product_observation", assessmentOnly: true,
      productObservation: {
        protocol, productId: 68, formulaVerifiedAt: "2026-11-09", hydrationLevel: 4, sensitive: false,
        choice: "start", startedAt: daysAgo(30), baselineDays: 5, baselineComfort: 3,
        analysisConsent: { version: "skin-product-internal-analysis-v2", grantedAt: daysAgo(30) },
        followUp: { days: 0, comfort: 1, used: "recommended", frequency: "daily", otherChanges: "no", reaction: "none", recordedAt: daysAgo(16) },
        ...extra,
      },
    });
    const successful = modern("moisturizer-clear", "cheek-tightness-v2");
    const unknown = modern("cleanser-unknown", "post-wash-tightness-v1", {
      followUp: { ...successful.productObservation.followUp, days: null },
    });
    const irritated = modern("serum-irritated", "serum-cheek-tightness-v1", {
      earlyCheck: { reaction: "stopped_irritation" },
    });
    const duplicate = modern("moisturizer-repeat", "cheek-tightness-v2", { startedAt: daysAgo(29) });
    await asUser(alice);
    for (const payload of [successful, unknown, irritated, duplicate]) await save(alice, [{ record_id: payload.id, expected_revision: 0, payload }]);
    await db.exec("reset role;");
    const results = (await db.query(report)).rows;
    assert.equal(results.length, 3, "different measurement questions are aggregated separately");
    const cohort = protocol => results.find(row => row.protocol === protocol);
    assert.equal(Number(cohort("cheek-tightness-v2").enrolled), 1, "repeat account does not inflate sample");
    assert.equal(Number(cohort("cheek-tightness-v2").comparable_none_without_reaction_or_stop), 1);
    assert.equal(Number(cohort("cheek-tightness-v2").lower_discomfort), 1);
    assert.equal(cohort("cheek-tightness-v2").enough_to_review, false);
    assert.equal(Number(cohort("post-wash-tightness-v1").unknown_outcomes), 1);
    assert.equal(Number(cohort("post-wash-tightness-v1").none_reported), 0);
    assert.equal(Number(cohort("serum-cheek-tightness-v1").none_reported), 1);
    assert.equal(Number(cohort("serum-cheek-tightness-v1").comparable_none_without_reaction_or_stop), 0);
    assert.equal(Number(cohort("serum-cheek-tightness-v1").irritation_reported), 1);
    const cosmetic = (id, protocol, report, extra = {}) => modern(id, protocol, {
      startedAt: daysAgo(45), baselineValue: 3, area: "nose", route: "texture",
      analysisConsent: { version: "cosmetic-outcome-analysis-v3", grantedAt: daysAgo(45) },
      followUp: { used: "recommended", frequency: "daily", otherChanges: "no", reaction: "none",
        recordedAt: daysAgo(17), value: 1, useDays: "28_plus", ...report },
      ...extra,
    });
    const before = (await db.query(report)).rows.length;
    const additions = [
      cosmetic("cosmetic-eligible", "cosmetic-blackhead-v1", {}),
      cosmetic("cosmetic-changed-more", "cosmetic-closed-v1", { value: 0, otherChanges: "yes" }),
      cosmetic("cosmetic-early", "cosmetic-texture-v1", { value: 0, recordedAt: daysAgo(24) }),
      cosmetic("cosmetic-no-consent", "cosmetic-dark-mark-v1", { value: 0 }, { route: "tone", analysisConsent: null }),
      cosmetic("cosmetic-not-allowed", "cosmetic-inflamed-v1", { value: 0 }),
    ];
    await asUser(alice);
    for (const payload of additions) await save(alice, [{ record_id: payload.id, expected_revision: 0, payload }]);
    await db.exec("reset role;");
    const expanded = (await db.query(report)).rows;
    assert.equal(expanded.length, before + 3, "only authorized protocols and consented data are counted");
    const cosmeticRow = protocol => expanded.find(row => row.protocol === protocol);
    const blackhead = cosmeticRow("cosmetic-blackhead-v1");
    assert.equal(blackhead.area, "nose");
    assert.equal(Number(blackhead.check_day), 28);
    assert.equal(Number(blackhead.improved_but_remaining), 1);
    assert.equal(Number(blackhead.comparable_improved_but_remaining_without_reaction_or_stop), 1);
    assert.equal(Number(blackhead.comparable_none_without_reaction_or_stop), 0);
    assert.equal(Number(cosmeticRow("cosmetic-closed-v1").none_reported), 1, "personal outcome is counted separately");
    assert.equal(Number(cosmeticRow("cosmetic-closed-v1").comparable_none_without_reaction_or_stop), 0, "multiple changes are not product evidence");
    assert.equal(Number(cosmeticRow("cosmetic-texture-v1").checked_in_window), 0);
    console.log("Journey SQL checks passed: RLS isolation, ownership guard, revisions, idempotence, atomic rollback, validation, anonymous denial, private username registry, single-use recovery and throttling.");
  } finally { await db.close(); }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
