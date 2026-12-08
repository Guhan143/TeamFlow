
import SubmissionTable from "./SubmissionTable";

export default function AdminSubmissionTable(props) {
  return (
    <SubmissionTable
      {...props}
      reviewLabel="Override"
      emptyTitle="No submissions found"
      emptyDescription="Organization submissions will appear here."
    />
  );
}
