import Demo from "../../../components/Demo";
import { CountUp } from "animbits/count-up";

export default function Page() {
  return (
    <Demo name="CountUp" below={<CountUp className="big" to={1234567.89} decimals={2} separator="." decimalMark="," suffix=" €" duration={3} />}>
      <div className="big"><CountUp to={12500} prefix="$" suffix="+" /></div>
      <div className="mid"><CountUp from={100} to={0} suffix="%" duration={1.5} /> left</div>
    </Demo>
  );
}
