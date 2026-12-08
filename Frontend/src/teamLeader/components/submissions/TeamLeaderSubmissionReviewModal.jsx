
import SubmissionReviewModal from "../../../components/submissions/SubmissionReviewModal";

export default function TeamLeaderSubmissionReviewModal(props) {
  return (
    <SubmissionReviewModal
      {...props}
      adminMode={false}
    />
  );
}
