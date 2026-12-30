import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ManageCookiesButton } from "@/components/ui/ManageCookiesButton";

export const metadata: Metadata = {
  title: "Cookie Policy & Preferences (UK PECR)",
  description:
    "Details of strictly necessary and optional cookies used on MOT Central & Repairs, plus instant preference management.",
};

export default function CookiePolicyPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#161616] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Cookie Policy" }]} dark />
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Cookie Policy
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            UK Privacy and Electronic Communications Regulations (PECR) Notice
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            How We Use Cookies
          </h2>
          <p className="mt-2">
            Under UK PECR and UK GDPR, strictly necessary cookies required for
            website security and saving your consent preference are active by
            default. Any optional analytics or marketing cookies remain strictly
            disabled until you provide clear, affirmative consent.
          </p>
          <div className="mt-5">
            <ManageCookiesButton />
          </div>
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            Cookie Inventory
          </h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F5F7FA] text-xs font-bold uppercase text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Cookie / Storage Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Purpose</th>
                  <th className="px-4 py-3">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-3 font-mono-tech font-semibold">
                    motc_cookie_prefs
                  </td>
                  <td className="px-4 py-3">Strictly Necessary</td>
                  <td className="px-4 py-3">
                    Stores your PECR cookie consent selection.
                  </td>
                  <td className="px-4 py-3">180 days</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-mono-tech font-semibold">
                    motc_admin_session
                  </td>
                  <td className="px-4 py-3">Strictly Necessary (Admin only)</td>
                  <td className="px-4 py-3">
                    HttpOnly, SameSite=Lax, HMAC-signed session token for
                    authorised staff logging into the workshop dashboard.
                  </td>
                  <td className="px-4 py-3">12 hours</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </article>
    </div>
  );
}
