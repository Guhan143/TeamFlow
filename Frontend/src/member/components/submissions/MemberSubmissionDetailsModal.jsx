import SubmissionDetailsModal from "../../../components/submissions/SubmissionDetailsModal";

export default function MemberSubmissionDetailsModal({
  open,
  task,
  onClose,
}) {
  return (
    <SubmissionDetailsModal
      open={open}
      task={task}
      onClose={onClose}
      canReview={false}
      canAdminOverride={false}
    />
  );
}