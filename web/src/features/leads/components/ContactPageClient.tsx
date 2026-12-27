'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  ShieldCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollRail } from '@/components/ui/layout-primitives';
import { SectionHeading } from '@/components/ui/section-heading';
import { SocialLinks } from '@/components/ui/social-links';
import { Textarea } from '@/components/ui/textarea';
import {
  buildResolvedSiteContact,
  type ResolvedSiteContact,
} from '@/config/site';
import { submitContact } from '@/features/leads/actions';
import {
  ContactChannelSelector,
  type ContactChannelPreference,
} from '@/features/leads/components/ContactChannelSelector';
import { LeadMockControls } from '@/features/leads/components/LeadMockControls';
import { ProjectWatchlistWidget } from '@/features/leads/components/ProjectWatchlistWidget';
import { TurnstileWidget } from '@/features/leads/components/TurnstileWidget';
import { WorkFeedbackForm } from '@/features/leads/components/WorkFeedbackForm';
import { useLeadFormSubmission } from '@/features/leads/components/use-lead-form-submission';
import { PREFERRED_CALL_WINDOWS } from '@/features/leads/constants';
import { trackAnalyticsEventOnce } from '@/lib/analytics/events';
import type { LeadMockUiConfig } from '@/lib/mocks/leads';
import { cn } from '@/lib/utils';

const CONSULTATION_TOPICS = [
  {
    id: 'legal',
    label: 'Thẩm định 6 mốc pháp lý',
    template:
      'Tôi muốn kiểm tra văn bản pháp lý gốc và các điều kiện cần lưu ý của dự án đang cân nhắc.',
  },
  {
    id: 'cashflow',
    label: 'Tính Stress-Test dòng tiền',
    template:
      'Tôi muốn tính bài toán dòng tiền vay/trả sau khi hết ân hạn 0% và mức bù hàng tháng ở lãi suất thả nổi.',
  },
  {
    id: 'compare',
    label: 'So sánh 2–3 dự án đang cân nhắc',
    template:
      'Tôi đang phân vân giữa một vài dự án và muốn đối chiếu công tâm về rủi ro, pháp lý và đơn giá thực tế.',
  },
  {
    id: 'private',
    label: 'Trao đổi riêng 1-1',
    template:
      'Tôi muốn trao đổi trực tiếp về tầm tài chính và phương án tích sản phù hợp.',
  },
] as const;

type ConsultationTopicId = (typeof CONSULTATION_TOPICS)[number]['id'];

function buildStarterMessage(
  topicId?: string,
  projectName?: string,
): string {
  const matched = CONSULTATION_TOPICS.find((topic) => topic.id === topicId);
  const base = matched ? matched.template : '';
  if (projectName && base) {
    return `Dự án quan tâm: ${projectName}. ${base}`;
  }
  if (projectName) {
    return `Tôi muốn tìm hiểu sâu hơn về dự án ${projectName}.`;
  }
  return base;
}

interface WatchlistProjectOption {
  id: string;
  name: string;
  slug: string;
}

export type ContactPageTab = 'consultation' | 'watchlist' | 'work';

interface ContactPageClientProps {
  mockConfig: LeadMockUiConfig;
  siteContact?: ResolvedSiteContact;
  initialTab?: ContactPageTab;
  initialTopic?: string;
  initialProjectName?: string;
  watchlistProjects?: readonly WatchlistProjectOption[];
}

export function ContactPageClient({
  mockConfig,
  siteContact,
  initialTab = 'consultation',
  initialTopic,
  initialProjectName,
  watchlistProjects = [],
}: ContactPageClientProps) {
  const resolvedContact = siteContact ?? buildResolvedSiteContact();
  const [selectedTopicId, setSelectedTopicId] =
    useState<ConsultationTopicId | null>(
      () =>
        CONSULTATION_TOPICS.find((item) => item.id === initialTopic)?.id ?? null,
    );
  const [contactChannel, setContactChannel] =
    useState<ContactChannelPreference>('ZALO_PDF_ONLY');
  const [callWindow, setCallWindow] = useState<string>(PREFERRED_CALL_WINDOWS[1]);
  const [messageValue, setMessageValue] = useState(() =>
    buildStarterMessage(initialTopic, initialProjectName),
  );
  const [messageEditedByUser, setMessageEditedByUser] = useState(false);
  const [watchlistProjectId, setWatchlistProjectId] = useState<string>(
    watchlistProjects[0]?.id ?? '',
  );
  const hasWatchlist = watchlistProjects.length > 0;
  const [activeTab, setActiveTab] = useState<ContactPageTab>(() =>
    initialTab === 'watchlist' && !hasWatchlist ? 'consultation' : initialTab,
  );

  const consultationTabRef = useRef<HTMLButtonElement>(null);
  const watchlistTabRef = useRef<HTMLButtonElement>(null);
  const workTabRef = useRef<HTMLButtonElement>(null);

  const {
    formRef,
    isPending,
    setTurnstileToken,
    turnstileResetCounter,
    isSubmitDisabled,
    handleSubmit,
  } = useLeadFormSubmission({
    sourcePage: '/contact',
    action: submitContact,
    getSuccessMessage: () =>
      contactChannel === 'ZALO_PDF_ONLY'
        ? 'Đã ghi nhận! Tôi sẽ gửi file PDF bảng tính qua Zalo và tuyệt đối không gọi làm phiền.'
        : `Đã ghi nhận lịch hẹn trao đổi 15 phút (${callWindow}).`,
    prepareFormData: (formData) => {
      const topicLabel = selectedTopicId
        ? (CONSULTATION_TOPICS.find((t) => t.id === selectedTopicId)?.label ??
          selectedTopicId)
        : undefined;

      formData.set(
        'interestData',
        JSON.stringify({
          kind: 'consultation_request',
          preferredContactChannel: contactChannel,
          ...(contactChannel === 'CALL_SCHEDULED'
            ? { preferredCallWindow: callWindow }
            : {}),
          ...(topicLabel ? { topic: topicLabel } : {}),
          ...(initialProjectName ? { projectName: initialProjectName } : {}),
        }),
      );
    },
    onSuccess: () => {
      setSelectedTopicId(null);
      setMessageValue('');
      setMessageEditedByUser(false);
    },
  });

  const selectedWatchlistProject =
    watchlistProjects.find((p) => p.id === watchlistProjectId) ??
    watchlistProjects[0] ??
    null;

  const handleSwitchTab = (tab: ContactPageTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    if (tab !== 'consultation') {
      setTurnstileToken('');
    }
  };

  const tabOrder: ContactPageTab[] = selectedWatchlistProject
    ? ['consultation', 'watchlist', 'work']
    : ['consultation', 'work'];

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    current: ContactPageTab,
  ) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const currentIndex = tabOrder.indexOf(current);
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const nextTab =
      tabOrder[(currentIndex + step + tabOrder.length) % tabOrder.length];
    if (!nextTab) return;
    handleSwitchTab(nextTab);
    if (nextTab === 'consultation') consultationTabRef.current?.focus();
    else if (nextTab === 'watchlist') watchlistTabRef.current?.focus();
    else workTabRef.current?.focus();
  };

  const handleSelectTopic = (topicId: ConsultationTopicId) => {
    setSelectedTopicId(topicId);
    if (!messageEditedByUser || messageValue.trim().length === 0) {
      setMessageValue(buildStarterMessage(topicId, initialProjectName));
      setMessageEditedByUser(false);
    }
  };

  return (
    <main className="min-h-screen bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl space-y-8 px-4 sm:space-y-10 sm:px-6 lg:px-8">
        <SectionHeading
          as="h1"
          subtitle="Trao đổi 1-1 · Không chào mời làm phiền"
          title="Trao đổi bài toán tài chính"
          description="Tôi phản hồi trong 24 giờ làm việc bằng bảng tính Stress-Test dòng tiền và ghi chú 6 mốc pháp lý cho đúng dự án anh/chị đang cân nhắc."
          descriptionClassName="hidden sm:block"
          className="mb-0 sm:mb-0"
        />

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Cột trái trên desktop; xếp sau form chính trên mobile (< lg) */}
          <aside className="order-2 space-y-6 lg:order-1 lg:col-span-5">
            <div className="space-y-3.5 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:space-y-4 sm:p-6">
              <h2 className="font-sans text-xs font-semibold text-tlc-pine">
                Anh/chị sẽ nhận được gì trong 24h?
              </h2>
              {[
                [
                  '01',
                  'File bảng tính Stress-Test cá nhân hóa',
                  'Tính chính xác dòng tiền 3 mức lãi suất (8,5% · 11% · 12,5%) theo đúng vốn tự có của gia đình.',
                ],
                [
                  '02',
                  'Đối chiếu 6 mốc pháp lý mới nhất',
                  'Kiểm tra tình trạng GPXD, văn bản đủ ĐK bán hoặc tiến độ cấp Sổ hồng/Sổ đỏ thực tế.',
                ],
                [
                  '03',
                  'Danh sách điểm trừ cần kiểm tra khi đi xem nhà',
                  'Lưu ý thực tế về tiếng ồn mặt đường, hướng nắng Tây, mật độ thang máy và chi phí vận hành ẩn.',
                ],
              ].map(([index, title, description]) => (
                <div
                  key={index}
                  className="grid grid-cols-[28px_1fr] gap-2.5 border-t border-tlc-border pt-3 first:border-t-0 first:pt-0 sm:grid-cols-[32px_1fr] sm:gap-3 sm:pt-4"
                >
                  <span className="font-sans text-xs font-semibold tabular-nums text-tlc-pine">
                    {index}
                  </span>
                  <div>
                    <h3 className="font-heading text-sm font-medium text-tlc-ink sm:text-base">
                      {title}
                    </h3>
                    <p className="mt-1 hidden text-xs leading-relaxed text-tlc-body sm:block">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-5">
              <p className="font-sans text-xs font-semibold text-tlc-muted">
                Kênh kết nối trực tiếp
              </p>
              <div className="space-y-2 text-xs text-tlc-body">
                <a
                  href={resolvedContact.telHref}
                  className="inline-flex items-center gap-2 font-medium text-tlc-ink transition-colors hover:text-tlc-pine hover:underline"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-tlc-pine" aria-hidden="true" />
                  <span className="tabular-nums">{resolvedContact.phoneDisplay}</span>
                </a>
                {resolvedContact.mailtoHref && resolvedContact.email && (
                  <div>
                    <a
                      href={resolvedContact.mailtoHref}
                      className="inline-flex items-center gap-2 font-medium text-tlc-ink transition-colors hover:text-tlc-pine hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-tlc-pine" aria-hidden="true" />
                      <span>{resolvedContact.email}</span>
                    </a>
                  </div>
                )}
              </div>
              {resolvedContact.socialLinks.length > 0 && (
                <SocialLinks
                  variant="buttons"
                  links={resolvedContact.socialLinks}
                  className="pt-1"
                />
              )}
            </div>
          </aside>

          {/* Cột phải trên desktop; hiển thị ngay trên mobile (< lg) */}
          <div className="order-1 lg:order-2 lg:col-span-7">
            <div className="rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:p-8 dark:bg-tlc-surface">
              <ScrollRail
                wrapFrom="sm"
                role="tablist"
                aria-label="Chọn nhu cầu liên hệ"
                fadeBgClassName="from-tlc-elevated dark:from-tlc-surface"
                className="mb-6"
                railClassName="gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface p-1 sm:grid sm:grid-flow-col sm:auto-cols-fr dark:bg-tlc-canvas"
              >
                <button
                  ref={consultationTabRef}
                  id="contact-tab-consultation"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'consultation'}
                  aria-controls="contact-panel-consultation"
                  tabIndex={activeTab === 'consultation' ? 0 : -1}
                  onClick={() => handleSwitchTab('consultation')}
                  onKeyDown={(event) => handleTabKeyDown(event, 'consultation')}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors sm:text-sm',
                    activeTab === 'consultation'
                      ? 'bg-tlc-pine text-tlc-pine-on'
                      : 'text-tlc-body hover:text-tlc-ink',
                  )}
                >
                  <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Tư vấn 1-1</span>
                </button>
                {selectedWatchlistProject && (
                  <button
                    ref={watchlistTabRef}
                    id="contact-tab-watchlist"
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'watchlist'}
                    aria-controls="contact-panel-watchlist"
                    tabIndex={activeTab === 'watchlist' ? 0 : -1}
                    onClick={() => handleSwitchTab('watchlist')}
                    onKeyDown={(event) => handleTabKeyDown(event, 'watchlist')}
                    className={cn(
                      'flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors sm:text-sm',
                      activeTab === 'watchlist'
                        ? 'bg-tlc-pine text-tlc-pine-on'
                        : 'text-tlc-body hover:text-tlc-ink',
                    )}
                  >
                    <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Theo dõi dự án</span>
                  </button>
                )}
                <button
                  ref={workTabRef}
                  id="contact-tab-work"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'work'}
                  aria-controls="contact-panel-work"
                  tabIndex={activeTab === 'work' ? 0 : -1}
                  onClick={() => handleSwitchTab('work')}
                  onKeyDown={(event) => handleTabKeyDown(event, 'work')}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-[4px] px-3 py-2 text-xs font-medium transition-colors sm:text-sm',
                    activeTab === 'work'
                      ? 'bg-tlc-pine text-tlc-pine-on'
                      : 'text-tlc-body hover:text-tlc-ink',
                  )}
                >
                  <MessageSquareText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Góp ý &amp; Công việc</span>
                </button>
              </ScrollRail>

              {activeTab === 'work' ? (
                <div
                  id="contact-panel-work"
                  role="tabpanel"
                  aria-labelledby="contact-tab-work"
                >
                  <WorkFeedbackForm mockConfig={mockConfig} />
                </div>
              ) : activeTab === 'consultation' || !selectedWatchlistProject ? (
                <div
                  id="contact-panel-consultation"
                  role="tabpanel"
                  aria-labelledby="contact-tab-consultation"
                >
                  <form
                    ref={formRef}
                    action={handleSubmit}
                    className="space-y-6"
                    onFocusCapture={() =>
                      trackAnalyticsEventOnce('contact', 'start_lead', {
                        source_page: '/contact',
                      })
                    }
                  >
                    <input type="hidden" name="sourcePath" value="/contact" />

                    <ContactChannelSelector
                      contactChannel={contactChannel}
                      onContactChannelChange={setContactChannel}
                      callWindow={callWindow}
                      onCallWindowChange={setCallWindow}
                      variant="detailed"
                    />

                    {/* Trọng tâm trao đổi */}
                    <div className="space-y-2.5">
                      <p className="font-sans text-xs font-medium text-tlc-muted">
                        Chọn nhanh trọng tâm trao đổi (tùy chọn)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {CONSULTATION_TOPICS.map((topic) => {
                          const active = selectedTopicId === topic.id;
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => handleSelectTopic(topic.id)}
                              className={cn(
                                'inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-3 py-2 text-xs font-medium transition-colors',
                                active
                                  ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                                  : 'border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine',
                              )}
                            >
                              {active && (
                                <CheckCircle2
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              )}
                              <span>{topic.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-name"
                          className="block font-sans text-xs font-medium text-tlc-muted"
                        >
                          Họ tên / Danh xưng *
                        </label>
                        <Input
                          id="contact-name"
                          name="fullName"
                          required
                          placeholder="Ví dụ: Nguyễn Minh Tuấn"
                          className="h-11 rounded-[4px] border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="contact-phone"
                          className="block font-sans text-xs font-medium text-tlc-muted"
                        >
                          Số điện thoại / Zalo *
                        </label>
                        <Input
                          id="contact-phone"
                          name="phone"
                          type="tel"
                          required
                          placeholder="090 ··· ····"
                          className="h-11 rounded-[4px] border-tlc-border bg-tlc-canvas px-3 text-base tabular-nums text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-message"
                        className="block font-sans text-xs font-medium text-tlc-muted"
                      >
                        Bối cảnh &amp; Câu hỏi cụ thể
                      </label>
                      <Textarea
                        id="contact-message"
                        name="message"
                        value={messageValue}
                        onChange={(event) => {
                          setMessageValue(event.target.value);
                          setMessageEditedByUser(true);
                        }}
                        placeholder="Ví dụ: Đang cân nhắc 3PN Starlake The Prime (~22 tỷ) hoặc Ngoại Giao Đoàn, muốn tính dòng tiền vay 50% và check tiến độ sổ hồng..."
                        className="min-h-[115px] resize-none rounded-[4px] border-tlc-border bg-tlc-canvas p-3 text-base leading-relaxed text-tlc-ink placeholder:text-tlc-muted focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
                      />
                    </div>

                    <LeadMockControls
                      config={mockConfig}
                      controlId="contact-lead-mock-outcome"
                    />

                    <TurnstileWidget
                      action="contact"
                      resetCounter={turnstileResetCounter}
                      onTokenChange={setTurnstileToken}
                    />

                    <div className="flex gap-3 rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint p-3.5">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-tlc-pine"
                        aria-hidden="true"
                      />
                      <p className="text-xs leading-relaxed text-tlc-ink">
                        Cam kết minh bạch: Chỉ gửi tài liệu qua kênh anh/chị chọn
                        theo{' '}
                        <Link
                          href="/privacy"
                          className="font-semibold text-tlc-pine underline underline-offset-4"
                        >
                          chính sách bảo mật
                        </Link>
                        . Tuyệt đối không bán data hay gọi điện làm phiền.
                      </p>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitDisabled}
                      className="h-11 w-full cursor-pointer rounded-[4px] bg-tlc-pine text-sm font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                    >
                      {isPending
                        ? 'Đang gửi yêu cầu...'
                        : 'Gửi yêu cầu thẩm định 1-1'}
                      <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </Button>
                  </form>
                </div>
              ) : (
                <div
                  id="contact-panel-watchlist"
                  role="tabpanel"
                  aria-labelledby="contact-tab-watchlist"
                  className="space-y-5"
                >
                  {watchlistProjects.length > 1 && (
                    <div>
                      <label
                        htmlFor="contact-watchlist-project"
                        className="mb-1.5 block font-sans text-xs font-medium text-tlc-muted"
                      >
                        Chọn dự án muốn theo dõi
                      </label>
                      <div className="relative min-w-0">
                        <select
                          id="contact-watchlist-project"
                          value={selectedWatchlistProject.id}
                          onChange={(e) => setWatchlistProjectId(e.target.value)}
                          className="min-h-10 w-full appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-2 pl-3 pr-9 text-base font-medium leading-5 text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
                        >
                          {watchlistProjects.map((project) => (
                            <option key={project.id} value={project.id}>
                              {project.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  )}

                  <ProjectWatchlistWidget
                    projectId={selectedWatchlistProject.id}
                    projectName={selectedWatchlistProject.name}
                    sourcePath="/contact"
                    mockConfig={mockConfig}
                    variant="card"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
