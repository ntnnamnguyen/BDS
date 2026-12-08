import { getProjectCompletenessIssues } from './project-completeness.js';

const completeProject = {
  name: 'Dự án kiểm thử',
  slug: 'du-an-kiem-thu',
  description:
    'Mô tả nguyên bản đủ dài để giải thích dự án, phạm vi dữ liệu và các giới hạn quan trọng trước khi công bố.',
  location: 'Hà Nội',
  priceRange: 'Giá tham khảo theo dữ liệu đã kiểm tra',
  priceAsOf: '2026-11-29T00:00:00.000Z',
  legalStatus: 'Thông tin pháp lý đã được đối chiếu',
  legalSourceUrl: 'https://example.com/legal-source',
  legalCheckedAt: '2026-11-29T00:00:00.000Z',
  expectedYield: null,
  yieldAssumptions: 'Chưa đủ dữ liệu để công bố một mức lợi suất đáng tin cậy.',
  thumbnailUrl: 'https://example.com/project.jpg',
  imageRightsConfirmed: true,
  analysis: { pros: [], cons: ['Dữ liệu thanh khoản còn hạn chế.'] },
  analystName: 'Người phân tích đã xác minh',
  reviewerName: 'Người kiểm duyệt đã xác minh',
  commercialDisclosure:
    'Không ghi nhận quan hệ thương mại tại thời điểm kiểm tra.',
};

describe('getProjectCompletenessIssues', () => {
  it('accepts a project that satisfies the publish gate', () => {
    expect(getProjectCompletenessIssues(completeProject)).toEqual([]);
  });

  it('reports evidence, rights and risk fields when missing', () => {
    const issues = getProjectCompletenessIssues({
      ...completeProject,
      legalSourceUrl: null,
      imageRightsConfirmed: false,
      analysis: { pros: [], cons: [] },
    });

    expect(issues.map((issue) => issue.field)).toEqual(
      expect.arrayContaining([
        'legalSourceUrl',
        'imageRightsConfirmed',
        'analysis.cons',
      ]),
    );
  });

  it('requires yield assumptions even when no yield is published', () => {
    const issues = getProjectCompletenessIssues({
      ...completeProject,
      expectedYield: null,
      yieldAssumptions: null,
    });

    expect(issues.some((issue) => issue.field === 'yieldAssumptions')).toBe(
      true,
    );
  });
});
