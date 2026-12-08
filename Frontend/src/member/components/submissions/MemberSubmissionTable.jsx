import SubmissionTable from "../../../components/submissions/SubmissionTable";

export default function MemberSubmissionTable(props) {
  return (
    <SubmissionTable
      {...props}
      canReview={false}
      adminMode={false}
      reviewLabel="View"
      emptyTitle="No submissions found"
      emptyDescription="Your submitted tasks will appear here."
    />
  );
}