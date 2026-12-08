
import SubmissionFilters from "./SubmissionFilters";

export default function AdminSubmissionFilters(props) {
  return (
    <SubmissionFilters
      {...props}
      showProject
      showTeam
      searchPlaceholder="Search submitter, task, project or team..."
    />
  );
}
