
import CommentItem from "./CommentItem";
import CommentEmptyState from "./CommentEmptyState";

export default function CommentList({
  comments = [],
  currentUser,
  onUpdate,
  onDelete,
}) {
  if (!comments.length) {
    return <CommentEmptyState />;
  }

  return (
    <div className="space-y-4">
      {comments.map((comment) => (
        <CommentItem
          key={comment.id || comment._id}
          comment={comment}
          currentUser={currentUser}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
