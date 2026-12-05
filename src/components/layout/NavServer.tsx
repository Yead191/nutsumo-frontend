import getProfile from "@/helpers/next-fetch/core/getProfile";
import { CallManager } from "@/components/call/CallManager";
import { Navbar } from "./navbar";

export async function NavServer() {
  const user = await getProfile();
  // In-app calls ring on every page for logged-in customers and professionals.
  const canCall = user && (user.role === "USER" || user.role === "ARTISAN");
  const socketUrl =
    process.env.SOCKET_URL || new URL(process.env.BASE_URL || "http://localhost:5005").origin;
  return (
    <>
      <Navbar user={user} />
      {canCall ? (
        <CallManager me={{ id: String(user._id || user.id), name: user.name }} socketUrl={socketUrl} />
      ) : null}
    </>
  );
}
