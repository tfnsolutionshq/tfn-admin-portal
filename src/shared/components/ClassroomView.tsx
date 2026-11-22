import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getCohort, getFac, getStudent } from '@/data/selectors';
import type { PortalRole } from '@/data/types';
import { ago, uid } from '@/shared/utils/format';
import { Ic } from './Icon';
import { Av } from './ui/Avatar';
import { CustomDropdown } from './ui/CustomDropdown';
import { EmptyState } from './ui/EmptyState';

const KIND_LABELS: Record<string, string> = {
  announcement: 'Announcement',
  discussion: 'Discussion',
  question: 'Question',
};

export function ClassroomView({
  cid,
  role,
  note,
}: {
  cid: string;
  role: PortalRole;
  note?: string;
}) {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const cohort = getCohort(db, cid);
  const [postText, setPostText] = useState('');
  const [postAttach, setPostAttach] = useState<string | null>(null);
  const [postKind, setPostKind] = useState(role === 'stu' ? 'question' : 'announcement');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  if (!cohort) return null;

  const me =
    role === 'admin'
      ? db.staff.find((u) => u.id === ids.admin) || db.staff[0]
      : role === 'fac'
      ? getFac(db, ids.fac) || db.facs[0]
      : getStudent(db, ids.stu) || db.students[0];

  const myId = me.id;
  const myName = me.name;

  const kinds =
    role === 'stu'
      ? [
          { v: 'question', l: 'Ask a question' },
          { v: 'discussion', l: 'Start a discussion' },
        ]
      : [
          { v: 'announcement', l: 'Announcement' },
          { v: 'discussion', l: 'Discussion' },
          { v: 'question', l: 'Question' },
        ];

  const posts = db.posts
    .filter((p) => p.cohort === cid)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.getTime() - a.at.getTime());

  const handleSend = () => {
    const t = postText.trim();
    if (!t) {
      toast('Write something first', 'circle-alert');
      return;
    }
    updateDb((draft) => {
      draft.posts.push({
        id: uid('p'),
        cohort: cohort.id,
        author: { t: role, id: myId, name: myName },
        kind: postKind as 'announcement' | 'discussion' | 'question',
        text: t,
        at: new Date(),
        pinned: false,
        replies: [],
        likes: 0,
        attachment: postAttach,
      });
    });
    logAct(
      myName,
      `${postKind === 'announcement' ? 'posted an announcement' : 'posted'} in ${cohort.name}${
        postAttach ? ' with an attachment' : ''
      }`,
      'megaphone',
      'classroom'
    );
    setPostText('');
    setPostAttach(null);
    toast(`Posted to ${cohort.name}`);
  };

  const handleReply = (postId: string) => {
    const t = (replyMap[postId] || '').trim();
    if (!t) return;
    updateDb((draft) => {
      const p = draft.posts.find((x) => x.id === postId);
      if (p) p.replies.push({ author: myName, text: t, at: new Date() });
    });
    setReplyMap((prev) => ({ ...prev, [postId]: '' }));
  };

  const canPin = role !== 'stu';

  return (
    <div className="cr">
      <div className="composer">
        <Av name={myName} size={40} />
        <div className="comp-b">
          <textarea
            className="inp"
            rows={3}
            placeholder={
              role === 'stu'
                ? 'Ask your facilitator or share something with your cohort'
                : 'Share an update, resource or question with the cohort'
            }
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            aria-label="New post"
          />
          {postAttach && (
            <div className="post-att">
              <Ic name="paperclip" />
              <span>{postAttach}</span>
              <button
                type="button"
                className="iconbtn sm"
                onClick={() => setPostAttach(null)}
                aria-label="Remove attachment"
              >
                <Ic name="x" />
              </button>
            </div>
          )}
          <div className="comp-f">
            <CustomDropdown value={postKind} options={kinds} onChange={setPostKind} placeholder="Type" />
            <div className="row" style={{ gap: 8 }}>
              <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
                <Ic name="paperclip" />
                Attach
                <input
                  type="file"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setPostAttach(f.name);
                  }}
                />
              </label>
              <button type="button" className="btn btn-brand btn-sm" onClick={handleSend}>
                <Ic name="send" />
                Post to {cohort.name}
              </button>
            </div>
          </div>
        </div>
      </div>

      {note && (
        <div className="callout">
          <Ic name="info" />
          <span>{note}</span>
        </div>
      )}

      <div className="feed-l">
        {posts.length ? (
          posts.map((p) => {
            const mine = p.author.t === role && p.author.id === myId;
            return (
              <article key={p.id} className={`post ${p.pinned ? 'pinned' : ''}`}>
                <div className="post-h">
                  <Av name={p.author.name} size={38} />
                  <div>
                    <b>{p.author.name}</b>
                    <small>
                      {p.author.t === 'fac'
                        ? 'Facilitator'
                        : p.author.t === 'admin'
                        ? 'Admin'
                        : 'Student'}{' '}
                      · {ago(p.at)}
                    </small>
                  </div>
                  <div className="post-tags">
                    {p.pinned && (
                      <span className="pl info">
                        <Ic name="pin" />
                        Pinned
                      </span>
                    )}
                    <span className={`pl ${p.kind === 'announcement' ? 'warn' : 'mute'}`}>
                      {KIND_LABELS[p.kind]}
                    </span>
                  </div>
                </div>

                <p className="post-t">{p.text}</p>

                {p.attachment && (
                  <div className="post-att">
                    <Ic name="paperclip" />
                    <span>{p.attachment}</span>
                  </div>
                )}

                {p.replies.length > 0 && (
                  <div className="replies">
                    {p.replies.map((r, idx) => (
                      <div key={idx} className="reply">
                        <Av name={r.author} size={26} />
                        <div>
                          <b>{r.author}</b>
                          <small> {ago(r.at)}</small>
                          <p>{r.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="post-a">
                  <button
                    type="button"
                    className="lnk"
                    onClick={() =>
                      updateDb((draft) => {
                        const target = draft.posts.find((x) => x.id === p.id);
                        if (target) target.likes += 1;
                      })
                    }
                  >
                    <Ic name="heart" />
                    {p.likes}
                  </button>
                  <div className="reply-box">
                    <input
                      className="inp sm"
                      placeholder="Write a reply"
                      value={replyMap[p.id] || ''}
                      onChange={(e) =>
                        setReplyMap((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      aria-label="Reply"
                    />
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      onClick={() => handleReply(p.id)}
                    >
                      <Ic name="send" />
                    </button>
                  </div>
                  {canPin && (
                    <button
                      type="button"
                      className="lnk"
                      onClick={() =>
                        updateDb((draft) => {
                          const target = draft.posts.find((x) => x.id === p.id);
                          if (target) target.pinned = !target.pinned;
                        })
                      }
                    >
                      <Ic name="pin" />
                      {p.pinned ? 'Unpin' : 'Pin'}
                    </button>
                  )}
                  {(canPin || mine) && (
                    <button
                      type="button"
                      className="lnk bad"
                      onClick={() => {
                        updateDb((draft) => {
                          draft.posts = draft.posts.filter((x) => x.id !== p.id);
                        });
                        toast('Post removed');
                      }}
                    >
                      <Ic name="trash-2" />
                      Remove
                    </button>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <EmptyState
            title="No posts yet"
            text="Start the conversation with an announcement."
            icon="message-square"
          />
        )}
      </div>
    </div>
  );
}

