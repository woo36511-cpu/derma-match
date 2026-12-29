import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {BasicCareApprovalOptions} from "./BasicCareApprovalOptions";
import {selectReviewedBasicCare} from "../utils/basicCareApprovedOptions";
jest.mock("../utils/basicCareApprovedOptions",()=>({rankBasicCareOptions:jest.requireActual("../utils/basicCareApprovedOptions").rankBasicCareOptions,hasReviewedBasicCareRecords:true,availableBasicCareSlots:()=>["cleanser","toner","serum","cream"],canOfferBasicCare:({safety})=>safety?.blocked===false,selectReviewedBasicCare:jest.fn()}));
const props={safety:{blocked:false},context:{},routineReview:{},retained:[],slotReviews:{}};
test("does not expose products before opt-in; registration uses existing cream flow and no numerical claims",async()=>{
 const onRegister=jest.fn();selectReviewedBasicCare.mockResolvedValue([{id:"x",name:"테스트 보습 크림",volume:"75ml",manufacturerPurpose:"보습",directions:"소량 바름",sourceUrl:"https://example.com"}]);
 const {rerender}=render(<BasicCareApprovalOptions {...props} onRegister={onRegister}/>);
 expect(screen.queryByText(/테스트 보습 크림/)).toBeNull();
 fireEvent.click(screen.getByRole("checkbox"));
 expect(await screen.findByText("기존 추천과 기본 보습 후보 비교")).toBeTruthy();
 expect(screen.getAllByText(/테스트 보습 크림/).length).toBeGreaterThan(0);
 fireEvent.click(screen.getByRole("button",{name:/이미 사용 중인 제품 등록/}));expect(onRegister).toHaveBeenCalledWith("cream");
 expect(screen.getByText(/실제 수분감·제형·자극 정도 미확인/)).toBeTruthy();
 rerender(<BasicCareApprovalOptions {...props} safety={{blocked:true}} onRegister={onRegister}/>);
 expect(screen.queryByText(/테스트 보습 크림/)).toBeNull();
});


test("expanded slots compare separately and register using their own existing flow",async()=>{
 const onRegister=jest.fn();
 selectReviewedBasicCare.mockResolvedValue(["cleanser","toner","serum"].map(slot=>({id:slot,slot,name:"테스트 "+slot,volume:"100ml",manufacturerPurpose:"기본 관리",directions:"공식 사용법",sourceUrl:"https://example.com"})));
 render(<BasicCareApprovalOptions {...props} onRegister={onRegister}/>);
 fireEvent.click(screen.getByRole("checkbox"));
 expect(await screen.findByText("기존 추천과 기본 세안 후보 비교")).toBeTruthy();
 expect(screen.getByText("기존 추천과 기본 토너 후보 비교")).toBeTruthy();
 expect(screen.getByText("기존 추천과 기본 세럼 후보 비교")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:/사용감 기록 \(세안\)/}));
 fireEvent.click(screen.getByRole("button",{name:/사용감 기록 \(토너\)/}));
 fireEvent.click(screen.getByRole("button",{name:/사용감 기록 \(세럼\)/}));
 expect(onRegister.mock.calls).toEqual([["cleanser"],["toner"],["serum"]]);
});

test("formula evidence labels separate a disclosed amount and an unrequested goal from performance",async()=>{
 const {inferDailyFormulaFit}=require("../utils/dailyFormulaFit");
 const formulaFit=inferDailyFormulaFit({
  ingredients:["정제수","글리세린","나이아신아마이드 (2%)"],slot:"cream",
  context:{level:5,mainConcern:"dehydration",skinState:{dryness:6,oiliness:9}}
 });
 selectReviewedBasicCare.mockResolvedValue([{
  id:"reviewed",slot:"cream",name:"성분 비교용 크림",formulaFit,
  manufacturerPurpose:"보습",sourceUrl:"https://example.com/cream"
 }]);
 render(<BasicCareApprovalOptions {...props}/>);
 expect(screen.queryByText(/전성분 기반 추정/)).toBeNull();
 fireEvent.click(screen.getByRole("checkbox"));
 await screen.findByText("기존 추천과 기본 보습 후보 비교");
 expect(screen.getAllByText(/전성분 기반 추정 \(C등급\)/).length).toBeGreaterThan(0);
 expect(screen.getAllByText(/참고용, 순위에 미반영/).length).toBeGreaterThan(0);
 expect(screen.getAllByText(/제품에 표시된 함량 · 나이아신아마이드 \(2%\)/).length).toBeGreaterThan(0);
 expect(screen.getAllByText(/효능은 측정하지 않았어요/).length).toBeGreaterThan(0);
 expect(screen.queryByText(/사용자 응답 집계 반영/)).toBeNull();
});

test("explicit declared range resolves ties only after opt-in and resets",async()=>{
 const row=(id,number)=>({id,name:id,slot:'cream',manufacturerPurpose:'보습',sourceUrl:'https://example.com',
  publicEvidence:{quantitative:{ph:[],notes:[],conflicts:[],amounts:[{origin:'declared',sourceUrl:'https://example.com',
   relatedGoals:[],value:{name:'판테놀',number,percent:number,scope:'individual',unit:'%',basis:'unspecified'}}]}}});
 selectReviewedBasicCare.mockResolvedValue([row('a',5),row('b',2)]);
 render(<BasicCareApprovalOptions {...props}/>);
 fireEvent.click(screen.getByRole('checkbox'));
 await screen.findByText('표시 수치로 동점 후보 정렬');
 const first=()=>screen.getAllByRole('article')[0].textContent.charAt(0);
 expect(first()).toBe('a');
 fireEvent.change(screen.getByLabelText('표시 항목'),{target:{value:'판테놀'}});
 fireEvent.change(screen.getByLabelText('최솟값'),{target:{value:'1'}});
 fireEvent.change(screen.getByLabelText('최댓값'),{target:{value:'2'}});
 fireEvent.click(screen.getByText('범위 적용'));
 expect(first()).toBe('b');
 fireEvent.click(screen.getByText('초기화'));
 expect(first()).toBe('a');
});
