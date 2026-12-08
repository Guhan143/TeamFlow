
import SubmissionTable from "../../../components/submissions/SubmissionTable";

export default function TeamLeaderSubmissionTable(props) {
  return (
    <SubmissionTable
      {...props}
      reviewLabel="Review"
      emptyTitle="No member submissions"
      emptyDescription="Member submissions assigned to you will appear here."
    />
  );
}
