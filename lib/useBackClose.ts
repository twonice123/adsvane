"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

let seq = 0;
const mine = (id: number) => typeof window !== "undefined" && history.state?.avPop === id;

// While a pop-up (photo viewer, sheet, menu) is open, the phone's Back button
// closes it instead of leaving the page. Opening adds a history step; closing
// it any other way (✕, tapping outside, the pop-up going away) takes that step
// back off, so no empty steps are left behind and Back always goes to the
// previous screen.
export function useBackClose(open: boolean, onClose: () => void) {
  const router = useRouter();
  const id = useRef(0);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // A link tapped inside the pop-up: first take the pop-up's step off, then go.
  const goTo = useRef<string | null>(null);

  useEffect(() => {
    if (open && !id.current) {
      id.current = ++seq;
      history.pushState({ ...(history.state || {}), avPop: id.current }, "");
    } else if (!open && id.current) {
      const was = id.current;
      id.current = 0;
      if (mine(was)) history.back();
    }
  }, [open]);

  useEffect(() => {
    const onPop = () => {
      const href = goTo.current;
      if (href !== null) {
        goTo.current = null;
        // Let the router finish its own Back step first.
        setTimeout(() => router.push(href), 0);
        return;
      }
      if (!id.current || mine(id.current)) return;
      id.current = 0;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      // The pop-up was removed while still open (e.g. closed by its parent).
      // Wait a moment so a page change that caused it has already happened.
      const was = id.current;
      id.current = 0;
      if (was) setTimeout(() => mine(was) && history.back(), 0);
    };
  }, [router]);

  // Follow a link out of the pop-up. With a link: the pop-up's step is replaced
  // by the new page, so Back from there returns to the page under the pop-up.
  // Without a link: just stop the pop-up from stepping back when it closes.
  return (href?: string) => {
    const was = id.current;
    id.current = 0;
    if (href === undefined || !was || !mine(was)) {
      if (href !== undefined) router.push(href);
      return;
    }
    goTo.current = href;
    history.back();
  };
}

// Screens made of several steps on one page (sign up, report forms): each step
// gets its own history entry, so the phone's Back goes to the previous step
// instead of leaving the page.
export function useBackSteps(step: number, setStep: (n: number) => void) {
  const setRef = useRef(setStep);
  setRef.current = setStep;
  // Steps before the first one shown (e.g. a page opened part-way) have no entry.
  const base = useRef(step);
  const at = useRef(step);

  useEffect(() => {
    const cur = at.current;
    if (step > cur) {
      for (let n = cur + 1; n <= step; n++) history.pushState({ ...(history.state || {}), avStep: n }, "");
      at.current = step;
    } else if (step < cur) {
      // In-page Back button: go back in history too, so the steps stay in line.
      at.current = step;
      const back = cur - Math.max(step, base.current);
      if (back > 0) history.go(-back);
    }
  }, [step]);

  useEffect(() => {
    const onPop = () => {
      const n = Number(history.state?.avStep ?? base.current);
      if (n === at.current) return;
      at.current = n;
      setRef.current(n);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
}
