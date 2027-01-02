# Frontend PYQ module

`pyq-engine.js` exports a session controller for filtered practice, answer selection, question navigation, submission and countdown.

Run the backend at `http://127.0.0.1:8000`. Serve frontend files over HTTP; ES modules may not work from a `file://` URL.

Example:
```js
import { PyqSession } from "./pyq-engine.js";
const session = new PyqSession({ onChange: renderPractice });
await session.load({ classLevel: 11, chapter: "The Living World", limit: 30 });
session.select("B");
await session.submit();
```


Phase 1 CI runs JavaScript syntax checks for the main app, guest-session layer, and password-security helper before the Vitest regression suite.
