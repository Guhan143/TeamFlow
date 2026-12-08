
import SubmissionWorkspace from "../../components/submissions/SubmissionWorkspace";

export default function AdminSubmissions() {
  return (
    <SubmissionWorkspace
      role="admin"
      adminMode
      title="Submission Management"
      description="Monitor all organization submissions, inspect review history, and perform authorized administrative overrides."
    />
  );
}
