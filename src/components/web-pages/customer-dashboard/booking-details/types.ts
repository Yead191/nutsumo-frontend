import type { IBookingItem } from "@/helpers/next-fetch/apiActions/bookingActions";
import type { IBookingTrackingView } from "@/helpers/next-fetch/apiActions/trackingActions";

export interface BookingDetailsViewProps {
  booking: IBookingItem;
  /** Live trip state for on-site jobs (null when not applicable). */
  tracking?: IBookingTrackingView | null;
  socketUrl?: string;
}
