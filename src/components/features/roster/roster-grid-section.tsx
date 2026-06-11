import { VI_POLICE_TEXT } from "@/constants/locales/vi-police";
import type { MasterPost, PatrolAssignment } from "@/types";
import { parseShiftConfig, composeKey, DynamicShiftEntry } from "./roster-utils";
import { RosterGridShiftBox } from "./roster-grid-shift-box";

const GRID_TEXT = VI_POLICE_TEXT.roster.grid;
const COMMON_TEXT = VI_POLICE_TEXT.common;
const TEAM_BADGE_PREFIX = VI_POLICE_TEXT.roster.selectors.teamBadgePrefix;

export interface RosterGridSectionProps {
  title: string;
  posts: MasterPost[];
  filter: (post: MasterPost) => boolean;
  assignmentLookup: Map<string, PatrolAssignment>;
  squadId?: string;
  onEdit: (post: MasterPost, shiftEntry: DynamicShiftEntry, assignment: PatrolAssignment) => void;
}

export function RosterGridSection({
  title,
  posts,
  filter,
  assignmentLookup,
  squadId,
  onEdit,
}: RosterGridSectionProps) {
  const filteredPosts = posts.filter(filter);
  if (!filteredPosts.length) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-col items-center justify-between gap-1 text-center sm:flex-row sm:gap-0">
        <div className="flex flex-1 flex-col items-center sm:items-start">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs text-slate-500">{GRID_TEXT.legend}</p>
        </div>
      </div>
      <div className="overflow-x-auto rounded-3xl border">
        <div className="min-w-full bg-white">
          {/* Header row */}
          <div className="sticky top-0 z-10 grid grid-cols-[60px_280px_1fr] gap-4 bg-slate-50 px-4 py-3 text-xs uppercase tracking-wide text-slate-500">
            <div className="text-center font-semibold">STT</div>
            <div className="font-semibold">Tên chốt</div>
            <div className="font-semibold">Ca trực</div>
          </div>
          {/* Data rows */}
          <div className="divide-y divide-slate-200">
            {filteredPosts.map((post, index) => {
              const shiftEntries = parseShiftConfig(post.shiftConfig);
              return (
                <div
                  key={post.id}
                  className="grid grid-cols-[60px_280px_1fr] gap-4 px-4 py-3 align-top transition-colors hover:bg-slate-50"
                >
                  {/* STT */}
                  <div className="flex items-start justify-center pt-1 text-xs font-semibold text-slate-500">
                    {index + 1}
                  </div>
                  {/* Post Info */}
                  <div className="text-sm font-semibold text-slate-900">
                    <p>{post.name}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {post.description ?? COMMON_TEXT.empty.description}
                    </p>
                    {post.managingTeamName ? (
                      <span className="mt-2 inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                        [{(() => {
                          let normalized = post.managingTeamName.trim();
                          normalized = normalized.replace(/^(Tổ\s+)+/i, "Tổ ");
                          const teamName = normalized.startsWith("Tổ ") 
                            ? normalized 
                            : `${TEAM_BADGE_PREFIX} ${normalized}`;
                          return teamName;
                        })()}]
                      </span>
                    ) : null}
                  </div>
                  {/* Dynamic Shift Boxes */}
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {shiftEntries.map((shiftEntry) => {
                      const keyByIndex = composeKey(post.id, shiftEntry.index);
                      const keyByLabel = `${post.id}-${shiftEntry.label.toLowerCase().trim()}`;
                      
                      let assignment = assignmentLookup.get(keyByIndex);
                      if (!assignment) {
                        assignment = assignmentLookup.get(keyByLabel);
                      }
                      
                      return (
                        <div key={`${post.id}-${shiftEntry.index}`}>
                          <RosterGridShiftBox
                            post={post}
                            shiftEntry={shiftEntry}
                            assignment={assignment}
                            squadId={squadId}
                            onEdit={onEdit}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
