
import SubmissionFilters from "../../../components/submissions/SubmissionFilters";

export default function ManagerSubmissionFilters(props) {
  return (
    <SubmissionFilters
      {...props}
      showProject
      showTeam
      searchPlaceholder="Search Team Leader, task or project..."
    />
  );
}
