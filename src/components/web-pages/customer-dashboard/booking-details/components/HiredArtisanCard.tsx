import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, MessageSquare, MapPin, ExternalLink, Lock } from "lucide-react";
import { getImageUrl } from "@/lib/getImageUrl";
import type { IBookingUser } from "@/helpers/next-fetch/apiActions/bookingActions";
import { CallButtons } from "@/components/call/CallButtons";

interface HiredArtisanCardProps {
  artisan: IBookingUser;
  /** Chat opens once the booking is paid; calls only while it's running. */
  canMessage?: boolean;
  canCall?: boolean;
}

export function HiredArtisanCard({ artisan, canMessage = true, canCall = true }: HiredArtisanCardProps) {
  const avatarUrl = artisan?.image ? getImageUrl(artisan.image) : null;

  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3">
        <h3 className="font-display text-sm font-bold text-title">
          Hired Service Professional
        </h3>
        {artisan?.verified && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>ID Verified</span>
          </span>
        )}
      </div>

      <div className="flex items-start gap-4">
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-line bg-smoke shadow-2xs">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={artisan?.name || "Artisan"}
              fill
              className="object-cover"
              sizes="64px"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-slate-100 font-bold text-lg text-title">
              {artisan?.name?.charAt(0) || "P"}
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h4 className="min-w-0 font-display text-base font-bold text-title truncate">
              {artisan?.name}
            </h4>
          </div>

          {artisan?.location && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="min-w-0 break-words">{artisan.location}</span>
            </p>
          )}
        </div>
      </div>

      {/* QUICK ACTIONS ROW */}
      <div className="grid grid-cols-1 gap-3 pt-2 min-[400px]:grid-cols-2">
        <Link
          href={`/job-seeker/${artisan?._id}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white hover:border-primary hover:text-primary py-2.5 text-xs font-semibold text-title shadow-2xs transition-colors"
        >
          <ExternalLink className="h-4 w-4" />
          <span>View profile</span>
        </Link>

        {canMessage ? (
          <Link
            href={`/account/messages?recipient=${artisan?._id}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white py-2.5 text-xs font-semibold shadow-xs transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chat on Nutsumo</span>
          </Link>
        ) : (
          <span className="inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-line px-3 py-2.5 text-center text-xs font-medium text-muted">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Chat opens after payment</span>
          </span>
        )}
      </div>

      {artisan?._id && canCall ? (
        <CallButtons
          variant="pill"
          calleeId={artisan._id}
          name={artisan.name}
          image={artisan.image}
          role="ARTISAN"
        />
      ) : null}

      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Lock className="mt-0.5 h-3 w-3 shrink-0" />
        <span>
          Contact details stay private: calls and messages run inside Nutsumo. Keep payments on Nutsumo so your
          escrow protection and dispute support apply.
        </span>
      </p>
    </div>
  );
}
