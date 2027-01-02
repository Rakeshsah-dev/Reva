import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ActivityIndicator, Modal, ScrollView, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {TVFocusable, TVFocusGuide} from '../../../components/tv';
import AppText from '../../../components/ui/Text';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {extensionManager} from '../../../lib/services/ExtensionManager';
import {extensionStorage, ProviderExtension, ProviderSource} from '../../../lib/storage/extensionStorage';
import {bulkInstallCandidates, runBulkInstall, sameBulkSource, BulkInstallResult} from '../../../lib/services/bulkProviderInstall';
import useNavigationPreferencesStore from '../../../lib/zustand/navigationPreferencesStore';

export default function BulkProviderInstaller({source, available, installed, onClose, onChanged}: {
  source: ProviderSource;
  available: ProviderExtension[];
  installed: ProviderExtension[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const colors = useM3Colors();
  const hideAdult = useNavigationPreferencesStore(s => s.hideAdultProviders);
  const choices = useMemo(() => bulkInstallCandidates(available, installed, source, hideAdult), [available, installed, source, hideAdult]);
  // Selection is empty initially: an explicit Select all or per-row choice is required.
  const [selected, setSelected] = useState<string[]>([]);
  const [report, setReport] = useState<BulkInstallResult | null>(null);
  const [current, setCurrent] = useState<string>();
  const [total, setTotal] = useState(0);
  const [running, setRunning] = useState(false);
  const stopRef = useRef(false);
  const runningRef = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; stopRef.current = true; }; }, []);
  const choiceSet = new Set(choices.map(p => p.value));
  const count = selected.filter(v => choiceSet.has(v)).length;
  const all = choices.length > 0 && count === choices.length;
  const close = () => { if (runningRef.current) stopRef.current = true; else onClose(); };
  const currentSource = () => {
    const selected = extensionStorage.getSelectedProviderSources?.();
    return selected === undefined ? extensionStorage.getProviderSource() :
      selected.find(s => sameBulkSource(source, s));
  };
  const start = async (keys: string[]) => {
    if (runningRef.current || !sameBulkSource(source, currentSource())) return;
    const targets = choices.filter(p => keys.includes(p.value));
    if (!targets.length) return;
    runningRef.current = true; stopRef.current = false; setRunning(true); setTotal(targets.length);
    setReport({installed: [], failed: [], skipped: [], pending: targets.map(p => p.value)});
    try {
      const result = await runBulkInstall(targets, value =>
        bulkInstallCandidates(extensionStorage.getAvailableProviders(source.author), extensionStorage.getInstalledProviders(),
          currentSource(), useNavigationPreferencesStore.getState().hideAdultProviders)
          .find(p => p.value === value),
        p => extensionManager.installProvider(p),
        () => !stopRef.current && sameBulkSource(source, currentSource()),
        (next, active) => { if (mounted.current) { setReport(next); setCurrent(active); } });
      if (mounted.current) {
        setReport(result);
        setSelected([...result.failed, ...result.pending]);
      }
    } catch {
      if (mounted.current) setCurrent(undefined);
    } finally {
      runningRef.current = false;
      if (mounted.current) { setRunning(false); setCurrent(undefined); onChanged(); }
    }
  };
  const button = (label: string, press: () => void, disabled = false, primary = false, testID?: string) =>
    <TVFocusable testID={testID} accessibilityLabel={label} accessibilityRole="button" onPress={press} disabled={disabled} registerScreenFocus={false}
      style={{minHeight: 46, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 5,
        backgroundColor: primary ? colors.primary : colors.surfaceContainerHighest, justifyContent: 'center', opacity: disabled ? 0.55 : 1}}>
      <AppText role="labelLargeEmphasized" style={{color: primary ? colors.onPrimary : colors.onSurface, textAlign: 'center'}}>{label}</AppText>
    </TVFocusable>;
  const done = report ? report.installed.length + report.failed.length + report.skipped.length : 0;
  return (
    <Modal visible animationType="fade" transparent onRequestClose={close}>
      <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', padding: 18, justifyContent: 'center'}}>
        <TVFocusGuide autoFocus trapFocusRight trapFocusDown style={{maxHeight: '90%', backgroundColor: colors.surfaceContainerHigh, padding: 16, borderRadius: 8, gap: 12}}>
          <AppText role="titleLargeEmphasized" style={{color: colors.onSurface}}>Install providers</AppText>
          <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant}}>Source: {source.author}. Install only extensions from repositories you trust. Existing providers are skipped.</AppText>
          {report && <View accessibilityLiveRegion="polite" style={{gap: 6}}>
            <AppText testID="bulk-provider-progress" role="labelLargeEmphasized" style={{color: colors.primary}}>{done}/{total} processed</AppText>
            <View style={{height: 5, backgroundColor: colors.surfaceContainerHighest, borderRadius: 3, overflow: 'hidden'}}>
              <View style={{height: 5, width: `${total ? done / total * 100 : 0}%`, backgroundColor: colors.primary}} />
            </View>
            <AppText role="bodySmall" style={{color: colors.onSurface}}>{report.installed.length} installed · {report.failed.length} failed · {report.skipped.length} skipped · {report.pending.length} remaining</AppText>
            {running && <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <ActivityIndicator color={colors.primary} />
              <AppText role="bodySmall" style={{color: colors.onSurfaceVariant}}>{choices.find(p => p.value === current)?.display_name || current || 'Preparing...'}</AppText>
            </View>}
          </View>}
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
            {button(all ? 'Deselect all' : 'Select all', () => setSelected(all ? [] : choices.map(p => p.value)), running || !choices.length, false, 'bulk-select-all')}
            <AppText role="labelMediumEmphasized" style={{color: colors.onSurfaceVariant}}>{count} selected</AppText>
          </View>
          <ScrollView style={{maxHeight: 300}} keyboardShouldPersistTaps="handled">
            {choices.map(p => {
              const checked = selected.includes(p.value);
              return <TVFocusable key={p.value} testID={`bulk-provider-${p.value}`} accessibilityRole="checkbox" accessibilityLabel={p.display_name || p.value}
                accessibilityState={{checked}} disabled={running} registerScreenFocus={false} borderRadius={5}
                onPress={() => setSelected(v => v.includes(p.value) ? v.filter(k => k !== p.value) : [...v, p.value])}
                style={{minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8}}>
                <MaterialCommunityIcons name={checked ? 'checkbox-marked' : 'checkbox-blank-outline'} size={24} color={checked ? colors.primary : colors.onSurfaceVariant}/>
                <View style={{flex: 1}}>
                  <AppText role="bodyMedium" style={{color: colors.onSurface}}>{p.display_name || p.value}</AppText>
                  {report?.failed.includes(p.value) && <AppText role="bodySmall" style={{color: colors.error}}>Download failed</AppText>}
                </View>
              </TVFocusable>;
            })}
            {choices.length === 0 && <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant}}>No additional providers available.</AppText>}
          </ScrollView>
          <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end'}}>
            {button(running ? 'Stop after current' : 'Close', close)}
            {!running && !!report?.failed.length && button('Retry failed', () => { void start(report.failed); }, !report.failed.some(v => choiceSet.has(v)), false, 'bulk-retry')}
            {button(`Install selected (${count})`, () => { void start(selected); }, running || count === 0, true, 'bulk-install-selected')}
          </View>
        </TVFocusGuide>
      </View>
    </Modal>
  );
}
