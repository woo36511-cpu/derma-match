// Unresolved product-specific manual review decisions. Not safety measurements.
// Removal requires explicit, documented individual resolution; a changed hash
// routes to identity review rather than silently releasing the previous decision.
export const manualApprovalReviews=Object.freeze({
  "listed:04e414bd4bd8cd3eb1e85eb2": {
    "formulaHash": "c4dd017bde93a2dd720905e1d9bb6f883b8ed912413d1b0bb9612e435af903a4",
    "reason": "1차 세안 사용 모드 검토",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:0f1a9e7a250d849ada080372": {
    "formulaHash": "2dd0e44e3e30a2273141e70685c3e17930d035e791eeef1373533a8c16b41a43",
    "reason": "제조사 명시 대상 피부 범위",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:1aef618752cbac812a68cdea": {
    "formulaHash": "4a8110d02bc662730fe84131b476e3c2544a98c0219c3e1a83e8ca6d06bdee22",
    "reason": "프로테아제 및 구체 기능성 검토",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:2d1f8c45a44a9aea119fbd23": {
    "formulaHash": "cca20ba6e6218aad7f90d05a85508354651bdf7431f4b25d2ffd131054cb20d1",
    "reason": "제조사 명시 대상 피부 범위",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:669e0a165326ad49e99ff7e1": {
    "formulaHash": "4ac4d451bc8f643cf3a3642762951843dda19df703c073fc92a1c372aa7bd2ed",
    "reason": "제조사 명시 대상 피부 범위",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:69452e0d1efa0e8c7ce62cb1": {
    "formulaHash": "9134fea90805dc2ce14af3bce042c929c13820ac9b0924ed9f7e5552da19185a",
    "reason": "PDLLA 특수 목적 및 표기 검토",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  },
  "listed:d525733d04b3493172fc9b22": {
    "formulaHash": "dbb43c12c761fc5ab1bd09806eb81462265b09c6be80c1f5045dba4bcc1c0558",
    "reason": "기능성/사용기간 출처 충돌",
    "reviewedAt": "2026-12-23",
    "source": "https://github.com/woo36511-cpu/derma-match/issues/1251",
    "priorReview": "https://github.com/woo36511-cpu/derma-match/pull/1202"
  }
});
export function manualApprovalReviewReason(id,hash){
 if(!Object.hasOwn(manualApprovalReviews,id))return null;
 return manualApprovalReviews[id].formulaHash===hash?'manual_approval_review_pending':'manual_approval_identity_review';
}
