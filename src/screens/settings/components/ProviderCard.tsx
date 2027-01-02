import {MaterialCommunityIcons} from '@expo/vector-icons';
import React, {useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import {TVFocusable} from '../../../components/tv';
import ProviderAdultBadge from '../../../components/ProviderAdultBadge';
import ProviderCatalogBadge from '../../../components/ProviderCatalogBadge';
import {
  canBrowseProviderOnHome,
  canStreamFromProvider,
  isCatalogOnlyProvider,
} from '../../../lib/providers/capabilities';
import type {ProviderExtension} from '../../../lib/storage/extensionStorage';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {useTVFocusBorderColor} from '../../../lib/tv/useTVFocusBorderColor';
import {isTV} from '../../../lib/tv/constants';
import {
  DeprecatedProviderChip,
  MetadataChip,
  ProviderStatusBadge,
  ProviderTestStatus,
} from './ProviderStatusBadge';
import {ProviderCardActions} from './ProviderCardActions';

export type {ProviderTestStatus};

interface ProviderCardProps {
  provider: ProviderExtension;
  itemKey: string;
  sourceLabel?: string;
  installed: boolean;
  active: boolean;
  installing: boolean;
  updating: boolean;
  testStatus: ProviderTestStatus;
  hasUpdate: boolean;
  hasSettings?: boolean;
  deprecated?: boolean;
  onDeprecatedPress?: () => void;
  primary: string;
  onActivate: () => void;
  onInstall: () => void;
  onUpdate: () => void;
  onTest: () => void;
  onUninstall: () => void;
  onOpenSettings?: () => void;
}

const ProviderCard = ({
  provider,
  itemKey,
  sourceLabel,
  installed,
  active,
  installing,
  updating,
  testStatus,
  hasUpdate,
  hasSettings,
  deprecated,
  onDeprecatedPress,
  primary,
  onActivate,
  onInstall,
  onUpdate,
  onTest,
  onUninstall,
  onOpenSettings,
}: ProviderCardProps) => {
  const colors = useM3Colors();
  const canActivate = installed && canBrowseProviderOnHome(provider);
  const focusBorderColor = useTVFocusBorderColor();
  const [isCardFocused, setIsCardFocused] = useState(false);
  const resolvedSourceLabel =
    sourceLabel?.trim() || provider.source?.author || provider.source?.url;

  return (
    <View
      style={{
        marginHorizontal: 20,
        marginBottom: 10,
        overflow: isTV ? 'visible' : 'hidden',
        backgroundColor: colors.surfaceContainerLow,
        borderColor: isCardFocused
          ? focusBorderColor
          : active && !isTV
            ? colors.primary
            : colors.outlineVariant,
        borderRadius: 5,
        borderWidth: isCardFocused ? 2 : StyleSheet.hairlineWidth,
        borderLeftWidth: active ? 3 : isCardFocused ? 2 : StyleSheet.hairlineWidth,
        borderLeftColor: active && !isCardFocused ? primary : undefined,
        transform: [{scale: isCardFocused && !isTV ? 1.02 : 1}],
      }}>
      {isTV && isCardFocused ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: 5,
            borderWidth: 3,
            borderColor: focusBorderColor,
            zIndex: 20,
          }}
        />
      ) : null}
      {/* Header section - Focusable on TV if installed to activate */}
      <TVFocusable
        disabled={!canActivate}
        accessibilityState={{disabled: !canActivate, selected: active}}
        accessibilityLabel={canActivate ? `Use ${provider.display_name || provider.value}` : undefined}
        onFocus={() => setIsCardFocused(true)}
        onBlur={() => setIsCardFocused(false)}
        onPress={onActivate}
        showFocusBorder={false}
        focusScale={1.01}
        borderRadius={5}
        style={{
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 12,
        }}>
        <View
          style={{
            height: 46,
            width: 46,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            backgroundColor: active
              ? colors.primary
              : colors.surfaceContainerHighest,
            borderRadius: 5,
          }}>
          {provider.icon ? (
            <Image
              source={{uri: provider.icon}}
              style={{height: '100%', width: '100%'}}
              resizeMode="cover"
              resizeMethod="resize"
            />
          ) : (
            <MaterialCommunityIcons
              name="web"
              size={24}
              color={active ? colors.onPrimary : colors.onSurface}
            />
          )}
        </View>

        <View style={{marginLeft: 12, flex: 1, minWidth: 0}}>
          <View style={{flexDirection: 'row', alignItems: 'center'}}>
            <View
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: 'row',
                alignItems: 'center',
              }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: 'bold',
                  color: colors.onSurface,
                  flexShrink: 1,
                }}
                numberOfLines={1}>
                {provider.display_name || 'Unknown Provider'}
              </Text>
              <Text
                style={{
                  marginLeft: 8,
                  fontSize: 12,
                  fontWeight: '600',
                  fontVariant: ['tabular-nums'],
                  color: colors.onSurfaceVariant,
                  flexShrink: 0,
                }}>
                v{provider.version || 'Unknown'}
              </Text>
              {isCatalogOnlyProvider(provider) && <ProviderCatalogBadge />}
              {provider.adult === true && <ProviderAdultBadge />}
            </View>
            {installed && hasUpdate && (
              <TVFocusable
                testID={`update-provider-${itemKey}`}
                accessibilityLabel={`Update ${provider.display_name}`}
                disabled={updating}
                onPress={onUpdate}
                borderRadius={5}
                focusScale={1.15}
                style={{
                  marginLeft: 8,
                  height: 36,
                  width: 36,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary,
                  borderRadius: 5,
                }}>
                {updating ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <MaterialCommunityIcons
                    name="update"
                    size={20}
                    color={colors.onPrimary}
                  />
                )}
              </TVFocusable>
            )}
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              marginTop: 4,
            }}>
            <View
              style={{
                flex: 1,
                minWidth: 0,
                flexDirection: 'row',
                flexWrap: 'wrap',
              }}>
              <MetadataChip icon="web" label={provider.type || 'Unknown'} />
              {canStreamFromProvider(provider) && !canBrowseProviderOnHome(provider) &&
                <MetadataChip icon="information-outline" label="Search only" />}
              {resolvedSourceLabel && (
                <MetadataChip
                  icon="account"
                  label={resolvedSourceLabel}
                  capitalize={false}
                />
              )}
            </View>
            {installed && (
              <View style={{marginLeft: 8, marginTop: 8, flexShrink: 0}}>
                <ProviderStatusBadge status={testStatus} itemKey={itemKey} />
              </View>
            )}
          </View>
        </View>
      </TVFocusable>

      {installed && deprecated && onDeprecatedPress && (
        <DeprecatedProviderChip itemKey={itemKey} onPress={onDeprecatedPress} />
      )}

      <View
        style={{
          marginHorizontal: 16,
          height: StyleSheet.hairlineWidth,
          backgroundColor: colors.outlineVariant,
        }}
      />

      {/* Action Buttons: Test, Settings, Uninstall or Install */}
      <ProviderCardActions
        provider={provider}
        itemKey={itemKey}
        installed={installed}
        installing={installing}
        testStatus={testStatus}
        hasSettings={hasSettings}
        primary={primary}
        onInstall={onInstall}
        onTest={onTest}
        onUninstall={onUninstall}
        onOpenSettings={onOpenSettings}
      />
    </View>
  );
};

export default React.memo(ProviderCard);
