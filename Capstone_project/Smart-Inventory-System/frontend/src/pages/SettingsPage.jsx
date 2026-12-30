import { useCallback, useEffect, useState } from "react";
import { User, Lock, Shield, ExternalLink } from "lucide-react";
import {
  changePasswordApi,
  extractErrorMessage,
  getUsersApi,
  updateProfileApi,
  updateUserRoleApi,
  updateUserStatusApi,
} from "../api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Loader } from "../components/UI";
import { formatDateTime } from "../utils/format";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api";
const SWAGGER_URL = API_BASE.replace(/\/api\/?$/, "") + "/swagger-ui.html";

export default function SettingsPage() {
  const { user, isAdmin, refreshUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    department: user?.department || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPwd, setSavingPwd] = useState(false);

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      setLoadingUsers(true);
      const res = await getUsersApi();
      setUsers(res.data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    const timer = setTimeout(() => { loadUsers(); }, 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfileApi(profile);
      await refreshUser();
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    setSavingPwd(true);
    try {
      await changePasswordApi({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success("Password changed successfully");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  const handleRoleToggle = async (u) => {
    const nextRole = u.role === "ADMIN" ? "EMPLOYEE" : "ADMIN";
    try {
      await updateUserRoleApi(u.id, nextRole);
      toast.success(`${u.fullName} is now ${nextRole}`);
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleStatusToggle = async (u) => {
    try {
      await updateUserStatusApi(u.id, !u.active);
      toast.success(`${u.fullName} ${!u.active ? "activated" : "deactivated"}`);
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Account &amp; Application Settings</h2>
          <p>Manage your profile, security, and platform configuration</p>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="stat-icon purple"><User size={18} /></div>
              <div>
                <h3 className="card-title">Profile Information</h3>
                <p className="card-subtitle">{user?.email} • <span className="badge badge-purple">{user?.role}</span></p>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSave} style={{ display: "grid", gap: 14 }}>
            <div className="form-group">
              <label>Full Name</label>
              <input className="form-control" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input className="form-control" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Department</label>
              <input className="form-control" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile} style={{ justifySelf: "start" }}>
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="stat-icon blue"><Lock size={18} /></div>
              <div>
                <h3 className="card-title">Change Password</h3>
                <p className="card-subtitle">Passwords are stored securely using BCrypt hashing</p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} style={{ display: "grid", gap: 14 }}>
            <div className="form-group">
              <label>Current Password</label>
              <input type="password" required className="form-control" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input type="password" minLength={6} required className="form-control" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Confirm New Password</label>
              <input type="password" minLength={6} required className="form-control" value={passwords.confirmPassword} onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingPwd} style={{ justifySelf: "start" }}>
              {savingPwd ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div>
            <h3 className="card-title">Application Configuration</h3>
            <p className="card-subtitle">Connected backend API and documentation links</p>
          </div>
          <a href={SWAGGER_URL} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
            Swagger API Docs <ExternalLink size={14} />
          </a>
        </div>
        <div className="detail-grid" style={{ marginBottom: 0 }}>
          <div className="detail-item"><div className="detail-label">API Endpoint</div><div className="detail-value mono">{API_BASE}</div></div>
          <div className="detail-item"><div className="detail-label">Architecture</div><div className="detail-value">Spring Boot 4 Modular API + Event Bus</div></div>
          <div className="detail-item"><div className="detail-label">Database</div><div className="detail-value mono">MySQL (inventory_db)</div></div>
          <div className="detail-item"><div className="detail-label">Authentication</div><div className="detail-value">Stateless JWT (Bearer Token)</div></div>
        </div>
      </div>

      {isAdmin && (
        <div className="card">
          <div className="card-header">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="stat-icon green"><Shield size={18} /></div>
              <div>
                <h3 className="card-title">User &amp; Role Management</h3>
                <p className="card-subtitle">Admin-only controls for system accounts</p>
              </div>
            </div>
          </div>
          {loadingUsers ? (
            <Loader text="Loading users..." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="td-strong">{u.fullName}</td>
                      <td>{u.email}</td>
                      <td>{u.department || "—"}</td>
                      <td><span className={`badge ${u.role === "ADMIN" ? "badge-purple" : "badge-info"}`}>{u.role}</span></td>
                      <td><span className={`badge ${u.active ? "badge-success" : "badge-danger"}`}>{u.active ? "Active" : "Disabled"}</span></td>
                      <td className="td-muted">{formatDateTime(u.createdAt)}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-secondary btn-sm" onClick={() => handleRoleToggle(u)}>
                            Make {u.role === "ADMIN" ? "EMPLOYEE" : "ADMIN"}
                          </button>
                          {u.id !== user?.id && (
                            <button
                              className={`btn btn-sm ${u.active ? "btn-danger" : "btn-success"}`}
                              onClick={() => handleStatusToggle(u)}
                            >
                              {u.active ? "Disable" : "Enable"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
