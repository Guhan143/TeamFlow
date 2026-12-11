
import { useEffect, useState } from "react";
import {
  X,
  Bell,
  CalendarDays,
  UserRound,
  Link2,
  FolderKanban,
  ClipboardList,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

import api from "../../services/api";
import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
  }).format(date);
};

const getResponseData = (response) => {
  const data = response?.data ?? response;

  return data?.item || data?.project || data?.task || data;
};

const ROLE_LABELS = {
  admin: "Admin",
  team_manager: "Team Manager",
  team_leader: "Team Leader",
  member: "Member",
};

const getRoleLabel = (role) =>
  ROLE_LABELS[role] || role?.replaceAll("_", " ") || "Unknown";

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tf-surface-secondary)] text-[var(--tf-muted)]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>

        <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
          {value || "Unavailable"}
        </p>
      </div>
    </div>
  );
}

function RelatedRecord({ icon: Icon, label, value, loading }) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-card)] p-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs text-[var(--tf-muted)]">{label}</p>

        {loading ? (
          <div className="mt-2 flex items-center gap-2 text-xs text-[var(--tf-muted)]">
            <LoaderCircle size={13} className="animate-spin" />
            Loading {label.toLowerCase()}...
          </div>
        ) : (
          <p className="mt-1 break-words text-sm font-semibold text-[var(--tf-text)]">
            {value || "Name unavailable"}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AdminNotificationDetails({
  notification,
  onClose,
}) {
  const [relatedRecords, setRelatedRecords] = useState({
    projectName: "",
    taskTitle: "",
    loadingProject: false,
    loadingTask: false,
  });

  useEffect(() => {
    if (!notification) return;

    let cancelled = false;

    const fetchRelatedRecords = async () => {
      const projectId = notification.project_id;
      const taskId = notification.task_id;

      setRelatedRecords({
        projectName: "",
        taskTitle: "",
        loadingProject: Boolean(projectId),
        loadingTask: Boolean(taskId),
      });

      const requests = [];

      if (projectId) {
        requests.push(
          api
            .get(`/projects/${projectId}`)
            .then((response) => ({
              type: "project",
              data: getResponseData(response),
            }))
            .catch(() => ({
              type: "project",
              data: null,
            }))
        );
      }

      if (taskId) {
        requests.push(
          api
            .get(`/tasks/${taskId}`)
            .then((response) => ({
              type: "task",
              data: getResponseData(response),
            }))
            .catch(() => ({
              type: "task",
              data: null,
            }))
        );
      }

      const results = await Promise.all(requests);

      if (cancelled) return;

      const nextState = {
        projectName: "",
        taskTitle: "",
        loadingProject: false,
        loadingTask: false,
      };

      results.forEach((result) => {
        if (result.type === "project") {
          nextState.projectName =
            result.data?.name ||
            result.data?.project_name ||
            "";
        }

        if (result.type === "task") {
          nextState.taskTitle =
            result.data?.title ||
            result.data?.task_title ||
            "";
        }
      });

      setRelatedRecords(nextState);
    };

    fetchRelatedRecords();

    return () => {
      cancelled = true;
    };
  }, [notification?.project_id, notification?.task_id]);

  if (!notification) return null;

  const notificationType = (
    notification.notification_type || "general"
  ).replaceAll("_", " ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto">
        <Card>
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--tf-border)] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Bell size={20} />
              </div>

              <div className="min-w-0">
                <h2 className="text-lg font-bold text-[var(--tf-text)]">
                  Admin Notification Details
                </h2>

                <p className="mt-0.5 text-sm text-[var(--tf-muted)]">
                  Notification information and delivery details
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              title="Close details"
            >
              <X size={18} />
            </Button>
          </div>

          <div className="space-y-6 py-5">
            {/* Notification information */}
            <section>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant="info">
                  {notificationType}
                </Badge>

                <Badge variant={notification.is_read ? "success" : "warning"}>
                  {notification.is_read ? "Read" : "Unread"}
                </Badge>
              </div>

              <h3 className="text-xl font-bold text-[var(--tf-text)]">
                {notification.title || "Notification"}
              </h3>

              <div className="mt-4 rounded-xl border border-[var(--tf-border)] bg-[var(--tf-surface-secondary)] p-4">
                <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--tf-text)]">
                  {notification.message || "No message available."}
                </p>
              </div>
            </section>

            {/* Sender and recipient */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <DetailItem
                icon={ShieldCheck}
                label="Sent By"
                value={
                  notification.actor_name ||
                  "Admin"
                }
              />

              <DetailItem
                icon={UserRound}
                label="Recipient"
                value={notification.recipient_name || "Unknown recipient"}
              />

              <DetailItem
                icon={UserRound}
                label="Recipient Role"
                value={getRoleLabel(notification.recipient_role)}
              />

              <DetailItem
                icon={CalendarDays}
                label="Sent Date"
                value={formatDate(notification.created_at)}
              />
            </section>

            {/* Related records */}
            {(notification.project_id || notification.task_id) && (
              <section className="space-y-3">
                <div className="flex items-center gap-2 border-b border-[var(--tf-border)] pb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Link2 size={17} />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-[var(--tf-text)]">
                      Related Records
                    </h3>

                    <p className="text-xs text-[var(--tf-muted)]">
                      Associated project and task
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {notification.project_id && (
                    <RelatedRecord
                      icon={FolderKanban}
                      label="Project"
                      value={relatedRecords.projectName}
                      loading={relatedRecords.loadingProject}
                    />
                  )}

                  {notification.task_id && (
                    <RelatedRecord
                      icon={ClipboardList}
                      label="Task"
                      value={relatedRecords.taskTitle}
                      loading={relatedRecords.loadingTask}
                    />
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end border-t border-[var(--tf-border)] pt-4">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
