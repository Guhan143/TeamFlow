
import SubmissionFilters from "../../../components/submissions/SubmissionFilters";

export default function TeamLeaderSubmissionFilters(props) {
  return (
    <SubmissionFilters
      {...props}
      showProject
      showTeam
      searchPlaceholder="Search member, task or project..."
    />
  );
}
