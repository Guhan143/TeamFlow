
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  UserCheck,
  RefreshCw,
  ShieldCheck,
  Briefcase,
  Crown,
  UserRound,
} from "lucide-react";

import { usersService } from "../../services/usersService";
import { getErrorMessage } from "../../utils/getErrorMessage";

import UsersFilters from "../../components/users/UsersFilters";
import UsersTable from "../../components/users/UsersTable";

import UserFormModal from "./UserFormModal";
import UserDetailsModal from "./UserDetailsModal";

import PageHeader from "../../components/common/PageHeader";
import KpiCard from "../../components/ui/KpiCard";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

const PAGE_SIZE = 10;

export default function UsersPage() {
  // =========================================
  // STATE
  // =========================================

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);

  const [stats, setStats] = useState({
    totalUsers: 0,
    active: 0,
    admins: 0,
    managers: 0,
    teamLeaders: 0,
    members: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  const [page, setPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // =========================================
  // DEBOUNCED SEARCH
  // =========================================

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // =========================================
  // FETCH USERS
  // =========================================

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await usersService.getUsers({
        role: role || undefined,
        is_active: status === "" ? undefined : status === "true",
        search: debouncedSearch || undefined,
        skip: (page - 1) * PAGE_SIZE,
        limit: PAGE_SIZE,
      });

      setUsers(response.items || []);
      setTotal(response.total || 0);
    } catch (err) {
      console.error("Users API error:", err.response?.data || err);

      setError(
        getErrorMessage(err, "Unable to load users.")
      );
    } finally {
      setLoading(false);
    }
  }, [role, status, debouncedSearch, page]);

  // =========================================
  // FETCH GLOBAL USER STATISTICS
  // =========================================

  const fetchStats = useCallback(async () => {
    try {
      const [
        allUsers,
        activeUsers,
        admins,
        managers,
        teamLeaders,
        members,
      ] = await Promise.all([
        usersService.getUsers({
          limit: 1,
        }),

        usersService.getUsers({
          is_active: true,
          limit: 1,
        }),

        usersService.getUsers({
          role: "admin",
          limit: 1,
        }),

        usersService.getUsers({
          role: "team_manager",
          limit: 1,
        }),

        usersService.getUsers({
          role: "team_leader",
          limit: 1,
        }),

        usersService.getUsers({
          role: "member",
          limit: 1,
        }),
      ]);

      setStats({
        totalUsers: allUsers.total || 0,
        active: activeUsers.total || 0,
        admins: admins.total || 0,
        managers: managers.total || 0,
        teamLeaders: teamLeaders.total || 0,
        members: members.total || 0,
      });
    } catch (err) {
      console.error(
        "User statistics error:",
        err.response?.data || err
      );
    }
  }, []);

  // =========================================
  // INITIAL FETCH
  // =========================================

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // =========================================
  // VIEW USER DETAILS
  // =========================================

  const handleViewUser = async (user) => {
    if (!user?.id) return;

    setSelectedUser(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const response = await usersService.getUserById(user.id);

      setSelectedUser(response);
    } catch (err) {
      console.error(
        "User details API error:",
        err.response?.data || err
      );

      setDetailsError(
        getErrorMessage(err, "Unable to load user details.")
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  // =========================================
  // CREATE USER
  // =========================================

  const handleCreate = async (payload) => {
    setSaving(true);

    try {
      await usersService.createUser(payload);

      setShowForm(false);
      setEditingUser(null);

      resetFilters();

      await fetchStats();
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // UPDATE USER
  // =========================================

  const handleUpdate = async (payload) => {
    if (!editingUser) return;

    setSaving(true);

    try {
      await usersService.updateUser(editingUser.id, payload);

      setShowForm(false);
      setEditingUser(null);

      await Promise.all([
        fetchUsers(),
        fetchStats(),
      ]);
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // ACTIVATE / DEACTIVATE USER
  // =========================================

  const handleToggleStatus = async (user) => {
    const action = user.is_active
      ? "deactivate"
      : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}?`
    );

    if (!confirmed) return;

    try {
      await usersService.updateUserStatus(
        user.id,
        !user.is_active
      );

      await Promise.all([
        fetchUsers(),
        fetchStats(),
      ]);
    } catch (err) {
      window.alert(
        getErrorMessage(err, "Unable to update user status.")
      );
    }
  };

  // =========================================
  // MODAL ACTIONS
  // =========================================

  const openCreate = () => {
    setEditingUser(null);
    setShowForm(true);
  };

  const openEdit = (user) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingUser(null);
  };

  const closeDetails = () => {
    setSelectedUser(null);
    setDetailsError("");
  };

  // =========================================
  // RESET FILTERS
  // =========================================

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setRole("");
    setStatus("");
    setPage(1);
  };

  // =========================================
  // REFRESH
  // =========================================

  const handleRefresh = async () => {
    setRefreshing(true);

    try {
      await Promise.all([
        fetchUsers(),
        fetchStats(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAGE_SIZE)
  );

  // =========================================
  // RENDER
  // =========================================

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <PageHeader
        title="User Management"
        description="Manage user accounts, roles and access."
        icon={Users}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={handleRefresh}
              loading={refreshing}
              disabled={refreshing}
            >
              <RefreshCw size={16} />
              Refresh
            </Button>

            <Button
              type="button"
              variant="primary"
              onClick={openCreate}
            >
              <UserPlus size={17} />
              Add User
            </Button>
          </>
        }
      />

      {/* KPI CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

        <KpiCard
          title="Total Users"
          value={stats.totalUsers}
          icon={Users}
          iconColor="primary"
        />

        <KpiCard
          title="Active Users"
          value={stats.active}
          icon={UserCheck}
          iconColor="success"
        />

        <KpiCard
          title="Admin Users"
          value={stats.admins}
          icon={ShieldCheck}
          iconColor="primary"
        />

        <KpiCard
          title="Team Managers"
          value={stats.managers}
          icon={Briefcase}
          iconColor="info"
        />

        <KpiCard
          title="Team Leaders"
          value={stats.teamLeaders}
          icon={Crown}
          iconColor="warning"
        />

        <KpiCard
          title="Members"
          value={stats.members}
          icon={UserRound}
          iconColor="success"
        />

      </div>

      {/* FILTERS */}

      <Card padding="md">
        <UsersFilters
          search={search}
          setSearch={setSearch}
          role={role}
          setRole={(value) => {
            setRole(value);
            setPage(1);
          }}
          status={status}
          setStatus={(value) => {
            setStatus(value);
            setPage(1);
          }}
          onReset={resetFilters}
        />
      </Card>

      {/* USERS TABLE */}

      <UsersTable
        users={users}
        loading={loading}
        error={error}
        page={page}
        totalPages={totalPages}
        totalItems={total}
        onPageChange={setPage}
        onRetry={fetchUsers}
        onView={handleViewUser}
        onEdit={openEdit}
        onToggleStatus={handleToggleStatus}
      />

      {/* CREATE / EDIT MODAL */}

      <UserFormModal
        open={showForm}
        user={editingUser}
        saving={saving}
        onClose={closeForm}
        onSubmit={
          editingUser
            ? handleUpdate
            : handleCreate
        }
      />

      {/* DETAILS LOADING */}

      {detailsLoading && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40">
          <div className="rounded-xl bg-[var(--tf-surface)] px-6 py-4 text-sm text-[var(--tf-text)] shadow-xl">
            Loading user details...
          </div>
        </div>
      )}

      {/* DETAILS ERROR */}

      {detailsError && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface)] p-5">

            <h3 className="font-semibold text-[var(--tf-text)]">
              Unable to load user details
            </h3>

            <p className="mt-2 text-sm text-[var(--tf-muted)]">
              {detailsError}
            </p>

            <div className="mt-4 flex justify-end">
              <Button
                variant="primary"
                onClick={() => setDetailsError("")}
              >
                Close
              </Button>
            </div>

          </div>
        </div>
      )}

      {/* USER DETAILS MODAL */}

      <UserDetailsModal
        user={selectedUser}
        onClose={closeDetails}
      />

    </div>
  );
}
