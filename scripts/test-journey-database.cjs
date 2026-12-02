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

    const daysAgo = days => new Date(Date.now() - days * 86400000).toISOString();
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
