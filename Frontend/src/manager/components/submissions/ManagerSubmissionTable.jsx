
import SubmissionTable from "../../../components/submissions/SubmissionTable";

export default function ManagerSubmissionTable(props) {
  return (
    <SubmissionTable
      {...props}
      reviewLabel="Verify"
      emptyTitle="No Team Leader submissions"
      emptyDescription="Submissions assigned to you by Team Leaders will appear here."
    />
  );
}
