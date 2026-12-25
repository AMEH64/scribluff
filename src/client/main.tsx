import "@fontsource-variable/figtree";
import "@fontsource/gochi-hand/400.css";
import "@fontsource/shrikhand/400.css";
import { createRoot } from "react-dom/client";
import { CODE_LETTERS } from "../game/constants.ts";
import { Home } from "./home.tsx";
import { Phone } from "./phone/phone.tsx";
import "./styles.css";
import { Tv } from "./tv/tv.tsx";

function App() {
  const path = location.pathname.toUpperCase();
  const code = new RegExp(`^/(TV/)?([${CODE_LETTERS}]{4})/?$`).exec(path);
  if (!code) return <Home />;
  return code[1] ? <Tv code={code[2]!} /> : <Phone code={code[2]!} />;
}

createRoot(document.getElementById("root")!).render(<App />);
