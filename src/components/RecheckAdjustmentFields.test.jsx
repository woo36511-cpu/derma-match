import {fireEvent, render, screen} from "@testing-library/react";
import {RecheckAdjustmentFields} from "./RecheckAdjustmentFields";
test("guest-compatible product adjustment questions distinguish cleanser from leave-on products", () => {
  const onChange=jest.fn();
  const {rerender}=render(<RecheckAdjustmentFields product={{id:1,category:"gel_cleanser"}} usage={{status:"consistent"}} onChange={onChange} />);
  fireEvent.change(screen.getByLabelText(/세안 직후/),{target:{value:"wash_tight"}});
  expect(onChange).toHaveBeenCalledWith(1,{routineReaction:"wash_tight"});
  fireEvent.change(screen.getByLabelText(/잔여감/),{target:{value:"residue"}});
  expect(onChange).toHaveBeenCalledWith(1,{cleansingResult:"residue"});
  rerender(<RecheckAdjustmentFields product={{id:2,category:"moisturizer"}} usage={{status:"consistent"}} onChange={onChange} />);
  expect(screen.queryByLabelText(/잔여감/)).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/가장 불편했던/),{target:{value:"moisture_tight"}});
  expect(onChange).toHaveBeenCalledWith(2,{routineReaction:"moisture_tight"});
  rerender(<RecheckAdjustmentFields product={{id:2,category:"moisturizer"}} usage={{status:"never_used"}} onChange={onChange} />);
  expect(screen.queryByLabelText(/가장 불편했던/)).not.toBeInTheDocument();
});
