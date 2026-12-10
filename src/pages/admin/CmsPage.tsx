import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CmsBlogEditor, CmsBlogTab } from '@/pages/admin/CmsBlogSection';
import { CmsCareerEditor, CmsCareersTab } from '@/pages/admin/CmsCareersSection';
import { CmsFaqEditor, CmsFaqsTab } from '@/pages/admin/CmsFaqsSection';
import { CmsStoriesTab, CmsStoryEditor } from '@/pages/admin/CmsStoriesSection';
import { CmsTalentEditor, CmsTalentTab } from '@/pages/admin/CmsTalentSection';
import { CmsVideoEditor, CmsVideosTab } from '@/pages/admin/CmsVideosSection';
import { Ic } from '@/shared/components/Icon';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { ChipsBar } from '@/shared/components/ui/TabsBar';

const CMS_TABS = [
  { id: 'blog', label: 'Blog posts', icon: 'newspaper' },
  { id: 'stories', label: 'Success stories', icon: 'quote' },
  { id: 'talent', label: 'Talent showcase', icon: 'award' },
  { id: 'careers', label: 'Careers', icon: 'briefcase' },
  { id: 'faqs', label: 'FAQs', icon: 'help-circle' },
  { id: 'videos', label: 'Videos', icon: 'video' },
] as const;

export function CmsEditorPage() {
  const { colKey, itemId } = useParams<{ colKey: string; itemId?: string }>();

  if (colKey === 'blog') {
    return <CmsBlogEditor itemId={itemId} />;
  }

  if (colKey === 'stories') {
    return <CmsStoryEditor itemId={itemId} />;
  }

  if (colKey === 'talent') {
    return <CmsTalentEditor itemId={itemId} />;
  }

  if (colKey === 'careers') {
    return <CmsCareerEditor itemId={itemId} />;
  }

  if (colKey === 'faqs') {
    return <CmsFaqEditor itemId={itemId} />;
  }

  if (colKey === 'videos') {
    return <CmsVideoEditor itemId={itemId} />;
  }

  return (
    <Card>
      <div className="empty">
        <Ic name="newspaper" />
        <p>This content section will be connected in the next integration step.</p>
        <Link className="btn btn-line btn-sm" to="/admin/cms?tab=blog" style={{ marginTop: 10 }}>
          Back to Website CMS
        </Link>
      </div>
    </Card>
  );
}

export function CmsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') || 'blog';
  const activeTab = CMS_TABS.some((t) => t.id === rawTab) ? rawTab : 'blog';
  const currentMeta = CMS_TABS.find((t) => t.id === activeTab)!;

  return (
    <>
      <PageHeader
        title="Website content"
        sub="Edit and publish what visitors see, with a preview before anything goes live. Programmes are managed in the Programme library."
      />

      <ChipsBar
        chips={CMS_TABS.map((t) => ({ id: t.id, label: t.label }))}
        active={activeTab}
        onChange={(nextTab) => setSearchParams({ tab: nextTab })}
      />

      {activeTab === 'blog' ? (
        <CmsBlogTab />
      ) : activeTab === 'stories' ? (
        <CmsStoriesTab />
      ) : activeTab === 'talent' ? (
        <CmsTalentTab />
      ) : activeTab === 'careers' ? (
        <CmsCareersTab />
      ) : activeTab === 'faqs' ? (
        <CmsFaqsTab />
      ) : activeTab === 'videos' ? (
        <CmsVideosTab />
      ) : (
        <Card>
          <div className="empty">
            <Ic name={currentMeta.icon} />
            <p>{currentMeta.label} will be connected in the next integration step.</p>
          </div>
        </Card>
      )}
    </>
  );
}
