import type { Metadata } from "next";
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { formatWorkshopAddress } from "@/config/business";
import { getBusinessConfig } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";
import { ContactFormClient } from "@/components/contact/ContactFormClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact & Workshop Location",
  description:
    "Contact MOT Central & Repairs online, view workshop opening hours, telephone, email, and directions once confirmed.",
};

export default async function ContactPage() {
  const config = await getBusinessConfig();
  const address = formatWorkshopAddress(config);

  return (
    <div className="bg-white">
      <SubpageHero
        breadcrumbs={[{ label: "Contact & Location" }]}
        photoSrc="/images/workshop/reception-workshop-interior.jpg"
        photoAlt="MOT Central & Repairs customer reception lounge and workshop bays"
      >
        <div className="max-w-3xl">
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Contact &amp; Workshop Location
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            Reach our workshop team directly or submit an enquiry below.
            Customer-facing address, telephone and opening hours display live
            once verified by the business owner.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Contact Information & Map / Placeholder */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8 space-y-6">
              <h2 className="text-xl font-extrabold text-[#161616]">
                Workshop Details
              </h2>

              <div className="space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Workshop Address
                    </p>
                    {address ? (
                      <>
                        <p className="mt-1 font-semibold text-[#161616]">
                          {address}
                        </p>
                        {config.contact.directionsUrl && (
                          <a
                            href={config.contact.directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#004AA3] hover:underline"
                          >
                            <span>Get Directions</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-slate-600">
                        Street address &amp; postcode pending owner confirmation.
                        Please confirm location details before travelling.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Telephone
                    </p>
                    {config.contact.phoneVerified && config.contact.phoneHref ? (
                      <a
                        href={config.contact.phoneHref}
                        className="mt-1 inline-block font-bold text-[#004AA3] hover:text-[#FD6210]"
                      >
                        {config.contact.phoneDisplay} (Click to Call)
                      </a>
                    ) : (
                      <p className="mt-1 text-slate-600">
                        Direct telephone number pending owner confirmation.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Email
                    </p>
                    {config.contact.emailVerified && config.contact.emailDisplay ? (
                      <a
                        href={`mailto:${config.contact.emailDisplay}`}
                        className="mt-1 inline-block font-bold text-[#004AA3] hover:text-[#FD6210]"
                      >
                        {config.contact.emailDisplay}
                      </a>
                    ) : (
                      <p className="mt-1 text-slate-600">
                        Direct email pending confirmation — enquiries submitted
                        via the form alongside are stored directly for workshop
                        review.
                      </p>
                    )}
                  </div>
                </div>

                {config.contact.whatsappEnabled && config.contact.whatsappNumber && (
                  <div className="flex items-start gap-3.5">
                    <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        WhatsApp Support
                      </p>
                      <a
                        href={`https://wa.me/${config.contact.whatsappNumber.replace(/[^0-9]/g, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block font-bold text-emerald-700 hover:underline"
                      >
                        Message Workshop on WhatsApp
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Opening Hours */}
              <div className="border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold text-[#161616]">
                    Opening Hours{" "}
                    {!config.openingHours.isVerified && (
                      <span className="ml-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        Pending Verification
                      </span>
                    )}
                  </h3>
                </div>
                <dl className="mt-3 space-y-2 text-xs">
                  {config.openingHours.schedule.map((row) => (
                    <div
                      key={row.day}
                      className="flex items-center justify-between border-b border-slate-200/70 pb-1.5"
                    >
                      <dt className="font-semibold text-slate-700">{row.day}</dt>
                      <dd className="text-slate-600">{row.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Map Embed (only rendered when verified Google Maps URL exists) */}
            {config.contact.googleMapsEmbedUrl ? (
              <div className="overflow-hidden rounded-3xl border border-slate-200 shadow-sm">
                <iframe
                  title="MOT Central & Repairs workshop location map"
                  src={config.contact.googleMapsEmbedUrl}
                  className="h-64 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-[#F5F7FA] p-6 text-xs text-slate-600">
                <p className="font-bold text-[#161616]">
                  Interactive Map Pending Address Confirmation
                </p>
                <p className="mt-1 leading-relaxed">
                  Google Maps directions and embedded pin activate automatically
                  once the verified workshop address and coordinates are supplied
                  in the central configuration.
                </p>
              </div>
            )}
          </div>

          {/* Right: Enquiry Form */}
          <div className="lg:col-span-7">
            <ContactFormClient />
          </div>
        </div>
      </section>
    </div>
  );
}
