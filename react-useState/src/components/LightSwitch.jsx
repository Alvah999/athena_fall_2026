import { useState } from "react";

function LightSwitch() {
  const [isOn, setOn] = useState(false);

  return (
    <button
      onClick={() => setOn((previous) => !previous)}
      style={{width:80, height:60,margin:" 0 auto",
        backgroundColor: isOn ? "yellow" : "black",
        color: isOn ? "black" : "white",
      }}
    >
      {isOn ? "🌑" : "💡"}
    </button>
  );
}

export default LightSwitch;