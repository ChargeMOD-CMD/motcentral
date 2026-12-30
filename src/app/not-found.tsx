import Link from "next/link";
import { ArrowLeft, CalendarCheck, Wrench } from "lucide-react";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#004AA3]/10 text-[#004AA3]">
        <Wrench className="h-8 w-8" aria-hidden="true" />
      </div>
      <p className="mt-6 font-mono-tech text-sm font-extrabold uppercase tracking-widest text-[#FD6210]">
        Error 404
      </p>
      <h1 className="mt-2 text-3xl font-extrabold text-[#161616] sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
        The page you requested could not be located. Return to the MOT Central
        &amp; Repairs homepage or jump straight to online appointment requests.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#161616] hover:border-[#004AA3]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>
        <Link
          href="/book"
          className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3 text-sm font-bold text-white hover:bg-[#e55306]"
        >
          <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          <span>Book an Appointment</span>
        </Link>
      </div>
    </section>
  );
}
