import { startTransition, type FormEvent } from "react";

// Send a form to its server action without React clearing what was typed.
// (A plain <form action> is reset after every submit, so an error like
// "That phone number doesn't look right" used to wipe the bio, phone and links.)
export function keepFields(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => action(fd));
  };
}
