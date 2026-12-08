
import SubmissionReviewModal from "../../../components/submissions/SubmissionReviewModal";

export default function ManagerSubmissionReviewModal(props) {
  return (
    <SubmissionReviewModal
      {...props}
      adminMode={false}
    />
  );
}
