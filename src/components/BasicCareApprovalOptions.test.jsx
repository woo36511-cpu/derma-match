import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {BasicCareApprovalOptions} from "./BasicCareApprovalOptions";
import {selectReviewedBasicCare} from "../utils/basicCareApprovedOptions";
jest.mock("../utils/basicCareApprovedOptions",()=>({hasReviewedBasicCareRecords:true,availableBasicCareSlots:()=>["cleanser","toner","serum","cream"],canOfferBasicCare:({safety})=>safety?.blocked===false,selectReviewedBasicCare:jest.fn()}));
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
