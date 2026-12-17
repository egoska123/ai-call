import { create } from "zustand";
import { type DB, type Key, type Row } from "@/entities/model";
import { repository, update, tick } from "@/services/data";
import { toast } from "sonner";
type State = { d: DB; sim: boolean };
export const useDB = create<State>(() => ({
  d: repository.load(),
  sim: localStorage.sim !== "off",
}));
export const current = () => useDB.getState().d;
export function commit(d: DB, msg = "Сохранено") {
  repository.save(d);
  useDB.setState({ d });
  if (msg) toast.success(msg);
}
export const save = (k: Key, r: Row, msg?: string) =>
  commit(update(current(), k, r), msg);
export function toggle() {
  const sim = !useDB.getState().sim;
  localStorage.sim = sim ? "on" : "off";
  useDB.setState({ sim });
}
window.addEventListener("pagehide", () => {
  if (localStorage.getItem("agro-demo-v1")) repository.save(current());
});
let n = 0;
setInterval(() => {
  if (useDB.getState().sim) {
    const d = tick(current(), ++n);
    useDB.setState({ d });
    if (n % 10 === 0) repository.save(d);
  }
}, 1000);
