import React, { useState } from 'react';
import { InteractiveHeroBanner } from '../components/dashboard/InteractiveHeroBanner';
import { MetricCards } from '../components/dashboard/MetricCards';
import { CyberCommandCenter3D } from '../components/3d/CyberCommandCenter3D';
import { InteractiveThreatAnalytics } from '../components/dashboard/InteractiveThreatAnalytics';
import { InteractiveQuickFixSpotlight } from '../components/dashboard/InteractiveQuickFixSpotlight';
import { InteractiveAICopilotChips } from '../components/dashboard/InteractiveAICopilotChips';
import { RecentScansList } from '../components/dashboard/RecentScansList';
import { SecurityScoreBreakdownModal } from '../components/scanner/SecurityScoreBreakdownModal';
import { useProject } from '../context/ProjectContext';

interface DashboardPageProps {
  setCurrentTab: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ setCurrentTab }) => {
  const { setSelectedVuln, vulnerabilities } = useProject();
  const [isScoreModalOpen, setIsScoreModalOpen] = useState<boolean>(false);
  const [selectedSeverityFilter, setSelectedSeverityFilter] = useState<string | null>(null);

  const handleSelectSeverityFilter = (severity: string | null) => {
    setSelectedSeverityFilter(severity);
  };

  const handleSelectAICopilotPrompt = (promptText: string) => {
    // Navigate to the AI Security Chatbot page
    setCurrentTab('ai-chatbot');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-in fade-in duration-500 pb-12">
      {/* 1. Interactive Holographic Hero Banner */}
      <InteractiveHeroBanner
        setCurrentTab={setCurrentTab}
        onOpenScoreModal={() => setIsScoreModalOpen(true)}
      />

      {/* 2. 6 Interactive Animated Metric Cards */}
      <MetricCards
        selectedFilter={selectedSeverityFilter}
        onFilterSeverity={handleSelectSeverityFilter}
        onNavigateTab={setCurrentTab}
      />

      {/* 3. Real-Time 3D Holographic Defense Command Center */}
      <CyberCommandCenter3D
        onNavigateFindings={() => setCurrentTab('findings')}
        onNavigateWorkspace={() => setCurrentTab('workspace')}
      />

      {/* 4. #1 Critical Threat Remediation Spotlight */}
      <InteractiveQuickFixSpotlight
        onNavigateWorkspace={() => setCurrentTab('workspace')}
        onNavigateApprovals={() => setCurrentTab('findings')}
      />

      {/* 4. Multi-View Interactive Security Analytics & Attack Surface Matrix */}
      <InteractiveThreatAnalytics
        selectedSeverityFilter={selectedSeverityFilter}
        onSelectSeverity={handleSelectSeverityFilter}
        onNavigateFindings={() => setCurrentTab('findings')}
      />

      {/* 5. 1-Click AI Security Copilot Prompts */}
      <InteractiveAICopilotChips
        onSelectPrompt={handleSelectAICopilotPrompt}
      />

      {/* 6. Recent Scans Timeline & AI Router HUD */}
      <RecentScansList
        onNavigateWorkspace={() => setCurrentTab('workspace')}
        onNavigateApprovals={() => setCurrentTab('findings')}
        onNavigateProviders={() => setCurrentTab('providers')}
      />

      {/* Interactive Waterfall Score Breakdown Modal */}
      <SecurityScoreBreakdownModal
        isOpen={isScoreModalOpen}
        onClose={() => setIsScoreModalOpen(false)}
        onNavigateToChat={() => setCurrentTab('ai-chatbot')}
      />
    </div>
  );
};
