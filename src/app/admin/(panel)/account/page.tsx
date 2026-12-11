import { ObjectId } from "mongodb";
import AccountPanel, { type DeviceRow } from "@/components/admin/AccountPanel";
import { requireAdmin } from "@/lib/server/auth/session";
import { currentDeviceTokenHash } from "@/lib/server/auth/setup";
import { collections } from "@/lib/server/db/collections";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account" };

export default async function AccountPage() {
  const admin = await requireAdmin();
  const adminId = new ObjectId(admin.id);
  const currentDevice = currentDeviceTokenHash();

  const { activeSessions, devices } = await collections()
    .then(async ({ sessions, devices }) => {
      const [count, rows] = await Promise.all([
        sessions.countDocuments({ adminId, expiresAt: { $gt: new Date() } }),
        devices.find({ adminId, expiresAt: { $gt: new Date() } }).sort({ lastUsedAt: -1 }).toArray(),
      ]);
      return {
        activeSessions: count,
        devices: rows.map<DeviceRow>((row) => ({
          id: row._id.toHexString(),
          label: row.label,
          lastUsedAt: row.lastUsedAt.toISOString(),
          expiresAt: row.expiresAt.toISOString(),
          current: row.tokenHash === currentDevice,
        })),
      };
    })
    .catch(() => ({ activeSessions: 1, devices: [] as DeviceRow[] }));

  return (
    <AccountPanel
      admin={{ name: admin.name, username: admin.username, email: admin.email, lastLoginAt: admin.lastLoginAt }}
      activeSessions={activeSessions}
      devices={devices}
    />
  );
}
