import SubmissionFilters from "../../../components/submissions/SubmissionFilters";

export default function MemberSubmissionFilters(props) {
  return (
    <SubmissionFilters
      {...props}
      showProject
      showTeam
      searchPlaceholder="Search my submissions..."
    />
  );
}