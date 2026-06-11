import EditOutlined from "@ant-design/icons/EditOutlined";
import type { MasterPost, PatrolAssignment } from "@/types";
import { 
  formatToolDisplay, 
  formatVehicleDisplay, 
  DynamicShiftEntry 
} from "./roster-utils";

export interface RosterGridShiftBoxProps {
  post: MasterPost;
  shiftEntry: DynamicShiftEntry;
  assignment?: PatrolAssignment;
  squadId?: string;
  onEdit: (post: MasterPost, shiftEntry: DynamicShiftEntry, assignment: PatrolAssignment) => void;
}

export function RosterGridShiftBox({
  post,
  shiftEntry,
  assignment,
  squadId,
  onEdit,
}: RosterGridShiftBoxProps) {
  const timeDisplay = `${shiftEntry.startTime} - ${shiftEntry.endTime}`;
  const hasOfficers = assignment?.officers && assignment.officers.length > 0;
  const hasVehicle = assignment?.vehicle;
  const hasTools = assignment?.supportTools && assignment.supportTools.length > 0;
  
  const canEdit = !!squadId && !!assignment;
  
  return (
    <div className="flex min-w-[220px] flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-left relative group">
      {canEdit && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit(post, shiftEntry, assignment);
          }}
          className="absolute top-2 right-2 p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded opacity-0 group-hover:opacity-100 transition-opacity"
          title="Chỉnh sửa phân công"
        >
          <EditOutlined className="text-sm" />
        </button>
      )}
      
      {/* Header: Shift label & time */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2 pr-6">
        <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
          {shiftEntry.label}
        </span>
        <span className="text-[10px] text-slate-400">{timeDisplay}</span>
      </div>

      {/* Officers with Leader indicator */}
      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase text-slate-400">CBCS</p>
        {hasOfficers ? (
          <div className="space-y-0.5">
            {assignment.leader && (
              <p className="text-xs font-semibold text-blue-700 flex items-center gap-1">
                {assignment.leader.fullName}
                <span className="text-[9px] bg-amber-100 text-amber-700 px-1 rounded">Tổ trưởng</span>
              </p>
            )}
            {assignment.officers
              .filter((officer) => officer.id !== assignment.leader?.id)
              .map((officer) => (
                <p key={officer.id} className="text-xs font-medium text-slate-800">
                  {officer.fullName}
                </p>
              ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">Chưa phân công</p>
        )}
      </div>

      {/* Vehicle */}
      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase text-slate-400">Phương tiện</p>
        {hasVehicle && assignment.vehicle ? (
          <p className="text-xs text-slate-700">{formatVehicleDisplay(assignment.vehicle)}</p>
        ) : (
          <p className="text-xs text-slate-400 italic">--</p>
        )}
      </div>

      {/* Tools */}
      <div className="space-y-1">
        <p className="text-[10px] font-medium uppercase text-slate-400">Công cụ hỗ trợ</p>
        {hasTools ? (
          <div className="flex flex-wrap gap-1">
            {assignment.supportTools?.map((tool) => (
              <span 
                key={tool.id} 
                className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600"
              >
                {formatToolDisplay(tool)}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">--</p>
        )}
      </div>
    </div>
  );
}
