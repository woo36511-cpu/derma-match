begin;

-- Historical survey_result includes opening concern questions before the result.
-- Keep accepting that event from older clients and report it separately.

alter table public.usage_funnel_events drop constraint usage_funnel_events_event_check;
alter table public.usage_funnel_events add constraint usage_funnel_events_event_check
check (event in (
  'visit',
  'survey_entry',
  'photo_screen',
  'photo_skipped',
  'photo_used',
  'routine_intake',
  'survey_start',
  'survey_result',
  'survey_first_answer',
  'survey_concern_entry',
  'survey_recommendation_shown',
  'screen_basicRoutineTrial',
  'screen_concernCheck',
  'screen_feedback',
  'screen_issueSelect',
  'screen_journey',
  'screen_moisturizerObservation',
  'screen_procedureGuide',
  'screen_quickRecommend',
  'screen_recheck',
  'screen_result',
  'screen_routineReview',
  'screen_routineReviewFromResult',
  'screen_savedRecheck',
  'screen_starter',
  'screen_symptomCheck',
  'screen_symptomResult',
  'feature_account',
  'feature_bookmark',
  'feature_camera_open',
  'feature_feedback_submit',
  'feature_photo_analysis',
  'feature_product_add',
  'feature_product_purchase',
  'feature_product_search',
  'feature_product_usage_start',
  'feature_quick_lookup',
  'feature_quick_medicines',
  'feature_quick_products',
  'feature_support',
  'feature_support_shop'
) or event ~ '^(survey|issue)_question_[1-9][0-9]?$');

create or replace view public.usage_stage_daily with (security_invoker = true) as
select (records.recorded_at at time zone 'Asia/Seoul')::date as day,
       records.event,
       coalesce(labels.label,
         case when records.event like 'survey_question_%' then '피부 설문 '
              else '고민 상세 설문 ' end || substring(records.event from '[0-9]+$') || '번 도달'
       ) as stage,
       count(*) as total
from public.usage_funnel_events records
left join (values
  ('visit', '방문'),
  ('survey_entry', '설문 시작 버튼'),
  ('photo_screen', '사진 안내 화면'),
  ('photo_skipped', '사진 건너뛰기'),
  ('photo_used', '사진 결과 사용'),
  ('routine_intake', '화장품 사용 질문'),
  ('survey_start', '첫 피부 상태 질문'),
  ('survey_result', '이전 집계 · 추가 고민 진입 또는 결과'),
  ('survey_first_answer', '첫 피부 질문 답변 선택'),
  ('survey_concern_entry', '추가 고민 질문 진입'),
  ('survey_recommendation_shown', '최종 추천 화면 표시'),
  ('screen_basicRoutineTrial', '간단 루틴 시작'),
  ('screen_concernCheck', '고민 변화 기록'),
  ('screen_feedback', '사용 후기'),
  ('screen_issueSelect', '피부 고민 선택'),
  ('screen_journey', '피부 변화 기록'),
  ('screen_moisturizerObservation', '보습제 사용 점검'),
  ('screen_procedureGuide', '시술 안내'),
  ('screen_quickRecommend', '빠른 추천'),
  ('screen_recheck', '재검사 질문'),
  ('screen_result', '재검사 결과'),
  ('screen_routineReview', '기존 제품 점검'),
  ('screen_routineReviewFromResult', '결과에서 기존 제품 점검'),
  ('screen_savedRecheck', '저장된 재검사 결과'),
  ('screen_starter', '기초 루틴 추천'),
  ('screen_symptomCheck', '증상 확인'),
  ('screen_symptomResult', '증상 확인 결과'),
  ('feature_account', '계정 메뉴'),
  ('feature_bookmark', '즐겨찾기 안내'),
  ('feature_camera_open', '카메라 열기'),
  ('feature_feedback_submit', '고객센터 의견 보내기 클릭'),
  ('feature_photo_analysis', '사진 분석 요청'),
  ('feature_product_add', '내 루틴에 제품 담기 클릭'),
  ('feature_product_purchase', '제품 구매 링크 클릭'),
  ('feature_product_search', '제품 검색'),
  ('feature_product_usage_start', '제품 사용 시작 클릭'),
  ('feature_quick_lookup', '홈 제품 검색'),
  ('feature_quick_medicines', '홈 약품 안내'),
  ('feature_quick_products', '홈 피부타입별 추천'),
  ('feature_support', '고객센터 열기'),
  ('feature_support_shop', '쿠팡 응원 링크 클릭')
) labels(event, label) on labels.event = records.event
group by 1, 2, 3;

create or replace view public.usage_funnel_daily with (security_invoker = true) as
select (recorded_at at time zone 'Asia/Seoul')::date as day,
       count(*) filter (where event = 'visit') as visits,
       count(*) filter (where event = 'survey_start') as surveys_started,
       count(*) filter (where event = 'survey_recommendation_shown') as results_reached
from public.usage_funnel_events
group by 1;

commit;
