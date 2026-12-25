import { type SubmitEvent, useState } from "react";
import { CODE_LETTERS } from "../game/constants.ts";
import { createRoom } from "./net.ts";

export function Home() {
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function join(event: SubmitEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(`/api/rooms/${code}`);
      if (response.ok) return location.assign(`/${code}`);
      setProblem("There's no room with that code. Check the TV and try again.");
    } catch {
      setProblem("Can't reach the game. Check that you're on the same wifi.");
    }
    setBusy(false);
  }

  async function host() {
    setBusy(true);
    try {
      location.assign(`/tv/${await createRoom()}`);
    } catch {
      setProblem("Couldn't start a game. Try again.");
      setBusy(false);
    }
  }

  return (
    <main className="home">
      <h1 className="logo">Scribluff</h1>
      <p className="lede">Draw something silly. Lie about what it is.</p>
      <form className="paper home-join" onSubmit={join}>
        <label htmlFor="code">Room code</label>
        <input
          id="code"
          className="code-input"
          value={code}
          onChange={(e) => {
            const letters = [...e.target.value.toUpperCase()].filter((l) => CODE_LETTERS.includes(l));
            setCode(letters.slice(0, 4).join(""));
            setProblem("");
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="home-problem"
        />
        <button className="button" disabled={busy || code.length !== 4}>
          Join
        </button>
        <p id="home-problem" className="problem" role="alert">
          {problem}
        </p>
      </form>
      <div className="home-host">
        <p>On the laptop or TV everyone can see?</p>
        <button className="button is-quiet" onClick={host} disabled={busy}>
          Put a game on this screen
        </button>
      </div>
    </main>
  );
}
