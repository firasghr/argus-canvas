import { ReviewRecords } from "#/components/features/review/review-records";
import {
  ReviewProjectMobileNavigation,
  ReviewProjectToolbar,
  useReviewProjectSection,
} from "#/components/features/review/review-project-navigation";
import { ReviewWorkspaceLayout } from "#/components/features/review/strix/workspace-layout";
import { useProject } from "#/hooks/query/use-projects";
import { useSearchParams } from "react-router";
import { reviewCopy } from "#/api/review/review-copy";
import { ReviewWorkspaceHeading } from "#/components/features/review/review-workspace-controls";

export default function ReviewRecordsPage() {
  const [params] = useSearchParams();
  const project = params.has("run")
    ? (params.get("project") ?? undefined)
    : undefined;
  const { data } = useProject(project);
  const view = useReviewProjectSection();
  return (
    <div className="flex h-full min-w-0">
      <ReviewWorkspaceLayout
        contentKey={params.get("run") ?? undefined}
        toolbar={
          <ReviewProjectToolbar
            project={project}
            name={data?.name}
            view={view}
          />
        }
        navigation={
          project && (
            <ReviewProjectMobileNavigation project={project} view={view} />
          )
        }
      >
        {!project && <ReviewWorkspaceHeading title={reviewCopy.records} />}
        <ReviewRecords framed />
      </ReviewWorkspaceLayout>
    </div>
  );
}
