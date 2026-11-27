import { useState } from "react";

function LightSwitch() {
  const [isOn, setOn] = useState(false);

  return (
    <button
      onClick={() => setOn((previous) => !previous)}
      style={{
        backgroundColor: isOn ? "yellow" : "black",
        color: isOn ? "black" : "white",
      }}
    >
      {isOn ? "Turn off" : "Turn on"}
    </button>
  );
}

export default LightSwitch;