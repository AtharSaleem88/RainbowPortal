import { CommonModule } from '@angular/common';
import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbModalModule, NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { RAINBOW_SUPERSTORE_BRANCHES } from '../products/data';
import { ThemedSelectComponent, ThemedSelectOption } from '../products/themed-select/themed-select.component';
import { REPORT_DEFINITIONS, ReportCategory, ReportDefinition } from './data';

@Component({
  selector: 'app-reporting',
  standalone: true,
  imports: [CommonModule, FormsModule, NgbModalModule, NgbTooltipModule, ThemedSelectComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './reporting.component.html',
  styleUrl: './reporting.component.scss',
})
export class ReportingComponent {
  title = 'Reporting & Exports';
  private modalService = inject(NgbModal);

  reports: ReportDefinition[] = REPORT_DEFINITIONS;
  selectedCategory: 'All' | ReportCategory = 'All';
  selectedBranch = 'all';
  startDate = new Date(Date.now() - 7 * 86400000).toISOString().substring(0, 10);
  endDate = new Date().toISOString().substring(0, 10);
  searchTerm = '';
  allOrdersForInvoices = true;
  toastMessage: string | null = null;
  activeReport: ReportDefinition | null = null;

  branchOptions: ThemedSelectOption[] = [
    { value: 'all', label: 'All Superstore Branches (10)' },
    ...RAINBOW_SUPERSTORE_BRANCHES.map(b => ({ value: b.id, label: b.name })),
  ];

  get categoryCounts() {
    return {
      All: this.reports.length,
      Customers: this.reports.filter(r => r.category === 'Customers').length,
      Operations: this.reports.filter(r => r.category === 'Operations').length,
      System: this.reports.filter(r => r.category === 'System').length,
      Performance: this.reports.filter(r => r.category === 'Performance').length,
    };
  }

  get filteredReports(): ReportDefinition[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.reports.filter(r => {
      const matchCategory = this.selectedCategory === 'All' || r.category === this.selectedCategory;
      const matchSearch = !q || r.title.toLowerCase().includes(q) || r.category.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }

  setCategory(cat: 'All' | ReportCategory): void {
    this.selectedCategory = cat;
  }

  resetFilters(): void {
    this.selectedCategory = 'All';
    this.selectedBranch = 'all';
    this.searchTerm = '';
  }

  downloadReport(report: ReportDefinition): void {
    const branchLabel = this.branchOptions.find(b => b.value === this.selectedBranch)?.label || 'All Branches';
    const scopeNote = report.hasAllOrdersSwitch
      ? (this.allOrdersForInvoices ? 'Scope: All Orders' : 'Scope: Delivered Orders Only')
      : `Branch: ${branchLabel}`;

    const csvLines = [
      `# ${report.title} (${scopeNote} | ${this.startDate} to ${this.endDate})`,
      report.columns.map(col => `"${col.replace(/"/g, '""')}"`).join(','),
      ...report.sampleRows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Rainbow_${report.id}_${this.startDate}_to_${this.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    this.triggerToast(`Downloaded "${report.title}" (${this.startDate} to ${this.endDate}).`);
  }

  openDetailsModal(report: ReportDefinition, content: any): void {
    this.activeReport = report;
    this.modalService.open(content, { size: 'lg', centered: true, scrollable: true });
  }

  triggerToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => {
      if (this.toastMessage === msg) this.toastMessage = null;
    }, 3500);
  }
}
