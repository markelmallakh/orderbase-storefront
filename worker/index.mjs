// Entry point. The logic is in handler.mjs so tests can import it: a Worker
// module may export nothing but handlers.
import { handle } from './handler.mjs';

export default { fetch: handle };
