import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

import { connectDB } from "../config/db.js";
import Permission from "../modules/admin/permissions/models/permission.model.js";
import RoleType from "../modules/admin/roleType/roleType.model.js";
import RolePermission from "../modules/admin/permissions/models/rolePermission.model.js";

const TRADE_APPROVAL_PERMISSIONS = [
  {
    key: "tradeApproval.access",
    module: "tradeApproval",
    menu: null,
    subMenu: null,
    action: "access",
    label: "Trade Approval Module Access",
    description: "Access the Trade Approval module in the sidebar",
    path: "/dashboard/trade-approval",
    icon: "ShieldCheck",
    order: 3,
    isActive: true,
  },
  {
    key: "tradeApproval.overview.read",
    module: "tradeApproval",
    menu: null,
    subMenu: "overview",
    action: "read",
    label: "Read Trade Approval Overview",
    description: "View Trade Approval overview dashboard and metrics",
    path: "/dashboard/trade-approval/overview",
    icon: null,
    order: 1,
    isActive: true,
  },
  {
    key: "tradeApproval.restrictedScripts.read",
    module: "tradeApproval",
    menu: null,
    subMenu: "restrictedScripts",
    action: "read",
    label: "Read Restricted Scripts",
    description: "View the Restricted Script Master List",
    path: "/dashboard/trade-approval/restricted-scripts",
    icon: null,
    order: 2,
    isActive: true,
  },
  {
    key: "tradeApproval.restrictedScripts.create",
    module: "tradeApproval",
    menu: null,
    subMenu: "restrictedScripts",
    action: "create",
    label: "Create Restricted Scripts",
    description: "Add new scripts to the Restricted Master List",
    path: null,
    icon: null,
    order: 2,
    isActive: true,
  },
  {
    key: "tradeApproval.restrictedScripts.update",
    module: "tradeApproval",
    menu: null,
    subMenu: "restrictedScripts",
    action: "update",
    label: "Update Restricted Scripts",
    description: "Edit or toggle status of scripts in the Restricted Master List",
    path: null,
    icon: null,
    order: 2,
    isActive: true,
  },
  {
    key: "tradeApproval.restrictedScripts.delete",
    module: "tradeApproval",
    menu: null,
    subMenu: "restrictedScripts",
    action: "delete",
    label: "Delete Restricted Scripts",
    description: "Remove scripts from the Restricted Master List",
    path: null,
    icon: null,
    order: 2,
    isActive: true,
  },
  {
    key: "tradeApproval.requests.read",
    module: "tradeApproval",
    menu: null,
    subMenu: "requests",
    action: "read",
    label: "Read Own Trade Approval Requests",
    description: "View own trade approval requests",
    path: "/dashboard/trade-approval/requests",
    icon: null,
    order: 3,
    isActive: true,
  },
  {
    key: "tradeApproval.requests.create",
    module: "tradeApproval",
    menu: null,
    subMenu: "requests",
    action: "create",
    label: "Create Trade Approval Request",
    description: "Submit a new stock/script buy approval request",
    path: null,
    icon: null,
    order: 3,
    isActive: true,
  },
  {
    key: "tradeApproval.requests.readAll",
    module: "tradeApproval",
    menu: null,
    subMenu: "requests",
    action: "readAll",
    label: "Read All Employee Trade Approval Requests",
    description: "View trade approval requests submitted by all employees",
    path: null,
    icon: null,
    order: 3,
    isActive: true,
  },
];

const seedTradeApprovalPermissions = async () => {
  await connectDB();

  const upsertedPermissions = [];
  for (const perm of TRADE_APPROVAL_PERMISSIONS) {
    const doc = await Permission.findOneAndUpdate(
      { key: perm.key },
      { $set: perm },
      { upsert: true, new: true, runValidators: true }
    );
    upsertedPermissions.push(doc);
    console.log(`Upserted permission: ${doc.key} (order: ${doc.order})`);
  }

  const permissionIds = upsertedPermissions.map((p) => p._id);

  // Assign all tradeApproval permissions to Super Admin role
  const superAdminRole = await RoleType.findOne({
    $or: [
      { roleType: "super_admin" },
      { roleType: "superadmin" },
      { displayRoleName: { $regex: /^super\s*admin$/i } },
    ],
  });

  if (!superAdminRole) {
    console.warn("Super Admin role not found in UserRoleTypeMaster. Skipped role assignment.");
  } else {
    await RolePermission.findOneAndUpdate(
      { roleTypeId: superAdminRole._id },
      { $addToSet: { permissionIds: { $each: permissionIds } } },
      { upsert: true, new: true }
    );
    console.log(
      `Assigned ${permissionIds.length} tradeApproval permissions to role "${superAdminRole.displayRoleName}" (${superAdminRole.roleType}).`
    );
  }
};

seedTradeApprovalPermissions()
  .then(async () => {
    await mongoose.disconnect();
    console.log("Trade Approval permissions seeding completed.");
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Failed to seed Trade Approval permissions:", err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
