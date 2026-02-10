import { useTheme } from '@emotion/react';
import styled from '@emotion/styled';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRecoilValue, useSetRecoilState } from 'recoil';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useOpenObjectRecordsSpreadsheetImportDialog } from '@/object-record/spreadsheet-import/hooks/useOpenObjectRecordsSpreadsheetImportDialog';
import { useChangeView } from '@/views/hooks/useChangeView';
import { usePerformViewAPIPersist } from '@/views/hooks/internal/usePerformViewAPIPersist';
import { usePerformViewAPIUpdate } from '@/views/hooks/internal/usePerformViewAPIUpdate';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { useOpenCreateViewDropdown } from '@/views/hooks/useOpenCreateViewDropown';
import { coreViewsByObjectMetadataIdFamilySelector } from '@/views/states/selectors/coreViewsByObjectMetadataIdFamilySelector';
import { coreViewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/coreViewsFromObjectMetadataItemFamilySelector';
import {
  IconChevronLeft,
  IconChevronRight,
  IconList,
  IconPencil,
  IconPlus,
  IconTrash,
  IconUpload,
} from 'twenty-ui/display';
import { MenuItem } from 'twenty-ui/navigation';

const BOTTOM_BAR_HEIGHT = 40;

const StyledBottomBar = styled.div`
  align-items: center;
  border-top: 1px solid ${({ theme }) => theme.border.color.medium};
  display: flex;
  height: ${BOTTOM_BAR_HEIGHT}px;
  min-height: ${BOTTOM_BAR_HEIGHT}px;
  width: 100%;
`;

const StyledIconButton = styled.button<{ isActive?: boolean }>`
  align-items: center;
  background: ${({ isActive, theme }) =>
    isActive ? theme.background.transparent.light : 'none'};
  border: none;
  border-right: 1px solid ${({ theme }) => theme.border.color.medium};
  color: ${({ theme }) => theme.font.color.secondary};
  cursor: pointer;
  display: flex;
  height: 100%;
  justify-content: center;
  padding: 0 ${({ theme }) => theme.spacing(2)};

  &:hover {
    background: ${({ theme }) => theme.background.transparent.light};
  }
`;

const StyledTabsContainer = styled.div`
  display: flex;
  flex: 1;
  overflow: hidden;
  position: relative;
`;

const StyledTabsScrollArea = styled.div`
  display: flex;
  overflow-x: hidden;
  scroll-behavior: smooth;
`;

const StyledTab = styled.button<{ isActive: boolean }>`
  align-items: center;
  background: ${({ isActive, theme }) =>
    isActive ? theme.background.primary : 'none'};
  border: none;
  border-right: 1px solid ${({ theme }) => theme.border.color.light};
  color: ${({ isActive, theme }) =>
    isActive ? theme.font.color.primary : theme.font.color.tertiary};
  cursor: pointer;
  display: flex;
  font-family: ${({ theme }) => theme.font.family};
  font-size: ${({ theme }) => theme.font.size.sm};
  font-weight: ${({ isActive }) => (isActive ? 500 : 400)};
  height: 100%;
  padding: 0 ${({ theme }) => theme.spacing(3)};
  white-space: nowrap;

  &:hover {
    background: ${({ theme }) => theme.background.transparent.light};
    color: ${({ theme }) => theme.font.color.primary};
  }
`;

const StyledScrollButton = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-left: 1px solid ${({ theme }) => theme.border.color.light};
  color: ${({ theme }) => theme.font.color.tertiary};
  cursor: pointer;
  display: flex;
  height: 100%;
  justify-content: center;
  padding: 0 ${({ theme }) => theme.spacing(1)};

  &:hover {
    background: ${({ theme }) => theme.background.transparent.light};
    color: ${({ theme }) => theme.font.color.primary};
  }
`;

const StyledContextMenu = styled.div<{ x: number; y: number }>`
  background: ${({ theme }) => theme.background.primary};
  border: 1px solid ${({ theme }) => theme.border.color.medium};
  border-radius: ${({ theme }) => theme.border.radius.md};
  box-shadow: ${({ theme }) => theme.boxShadow.strong};
  left: ${({ x }) => x}px;
  padding: ${({ theme }) => theme.spacing(1)} 0;
  position: fixed;
  top: ${({ y }) => y}px;
  z-index: 1000;
`;

const StyledRenameInput = styled.input`
  background: ${({ theme }) => theme.background.transparent.lighter};
  border: 1px solid ${({ theme }) => theme.color.blue};
  border-radius: ${({ theme }) => theme.border.radius.xs};
  color: ${({ theme }) => theme.font.color.primary};
  font-family: ${({ theme }) => theme.font.family};
  font-size: ${({ theme }) => theme.font.size.sm};
  height: 24px;
  outline: none;
  padding: 0 ${({ theme }) => theme.spacing(2)};
`;

const SCROLL_AMOUNT = 200;

export const ViewBottomTabBar = () => {
  const theme = useTheme();
  const scrollRef = useRef<HTMLDivElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [showScrollButtons, setShowScrollButtons] = useState(false);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    viewId: string;
    viewName: string;
  } | null>(null);

  const [editingViewId, setEditingViewId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const { objectMetadataItem, objectNameSingular, recordIndexId } =
    useRecordIndexContextOrThrow();

  const views = useRecoilValue(
    coreViewsFromObjectMetadataItemFamilySelector({
      objectMetadataItemId: objectMetadataItem.id,
    }),
  );

  const setCoreViewsForObject = useSetRecoilState(
    coreViewsByObjectMetadataIdFamilySelector(objectMetadataItem.id),
  );

  const { currentView } = useGetCurrentViewOnly();
  const { changeView } = useChangeView();
  const { openCreateViewDropdown } = useOpenCreateViewDropdown(recordIndexId);
  const { performViewAPIUpdate } = usePerformViewAPIUpdate();
  const { performViewAPIDestroy } = usePerformViewAPIPersist();
  const { openObjectRecordsSpreadsheetImportDialog } =
    useOpenObjectRecordsSpreadsheetImportDialog(objectNameSingular);

  const handleTabClick = useCallback(
    (viewId: string) => {
      changeView(viewId);
    },
    [changeView],
  );

  const handleAddView = useCallback(() => {
    openCreateViewDropdown(currentView);
  }, [currentView, openCreateViewDropdown]);

  const handleScroll = useCallback((direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount =
        direction === 'left' ? -SCROLL_AMOUNT : SCROLL_AMOUNT;
      scrollRef.current.scrollLeft += scrollAmount;
    }
  }, []);

  const handleScrollAreaUpdate = useCallback(() => {
    if (scrollRef.current) {
      const { scrollWidth, clientWidth } = scrollRef.current;
      setShowScrollButtons(scrollWidth > clientWidth);
    }
  }, []);

  const handleContextMenu = useCallback(
    (event: React.MouseEvent, viewId: string, viewName: string) => {
      event.preventDefault();
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        viewId,
        viewName,
      });
    },
    [],
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const handleRenameClick = useCallback(() => {
    if (contextMenu) {
      setEditingViewId(contextMenu.viewId);
      setEditingName(contextMenu.viewName);
      closeContextMenu();
    }
  }, [contextMenu, closeContextMenu]);

  const handleDeleteClick = useCallback(async () => {
    if (!contextMenu) {
      return;
    }

    const viewIdToDelete = contextMenu.viewId;
    closeContextMenu();

    if (viewIdToDelete === currentView?.id) {
      const remainingViews = views.filter(
        (view) => view.id !== viewIdToDelete,
      );
      if (remainingViews.length > 0) {
        changeView(remainingViews[0].id);
      }
    }

    setCoreViewsForObject((currentViews) =>
      currentViews.filter((view) => view.id !== viewIdToDelete),
    );

    await performViewAPIDestroy({ id: viewIdToDelete });
  }, [
    contextMenu,
    closeContextMenu,
    currentView?.id,
    views,
    changeView,
    setCoreViewsForObject,
    performViewAPIDestroy,
  ]);

  const handleRenameSave = useCallback(
    async (viewId: string, newName: string) => {
      setEditingViewId(null);
      const trimmedName = newName.trim();
      if (trimmedName.length === 0) {
        return;
      }

      await performViewAPIUpdate({
        id: viewId,
        input: { name: trimmedName },
      });
    },
    [performViewAPIUpdate],
  );

  const handleRenameKeyDown = useCallback(
    (event: React.KeyboardEvent, viewId: string) => {
      if (event.key === 'Enter') {
        handleRenameSave(viewId, editingName);
      } else if (event.key === 'Escape') {
        setEditingViewId(null);
      }
    },
    [editingName, handleRenameSave],
  );

  const handleImportClick = useCallback(() => {
    openObjectRecordsSpreadsheetImportDialog();
  }, [openObjectRecordsSpreadsheetImportDialog]);

  // Close context menu on outside click
  useEffect(() => {
    if (!contextMenu) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(event.target as Node)
      ) {
        setContextMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [contextMenu]);

  // Auto-focus and select rename input
  useEffect(() => {
    if (editingViewId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingViewId]);

  return (
    <>
      <StyledBottomBar>
        <StyledIconButton onClick={handleAddView} title="Create new view">
          <IconPlus size={theme.icon.size.md} />
        </StyledIconButton>
        <StyledIconButton title="View list">
          <IconList size={theme.icon.size.md} />
        </StyledIconButton>
        <StyledIconButton onClick={handleImportClick} title="Import CSV">
          <IconUpload size={theme.icon.size.md} />
        </StyledIconButton>
        <StyledTabsContainer>
          <StyledTabsScrollArea
            ref={scrollRef}
            onScroll={handleScrollAreaUpdate}
            onMouseEnter={handleScrollAreaUpdate}
          >
            {views.map((view) => (
              <StyledTab
                key={view.id}
                isActive={view.id === currentView?.id}
                onClick={() => handleTabClick(view.id)}
                onContextMenu={(event) =>
                  handleContextMenu(event, view.id, view.name)
                }
              >
                {editingViewId === view.id ? (
                  <StyledRenameInput
                    ref={renameInputRef}
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    onKeyDown={(event) => handleRenameKeyDown(event, view.id)}
                    onBlur={() => handleRenameSave(view.id, editingName)}
                    onClick={(event) => event.stopPropagation()}
                  />
                ) : (
                  view.name
                )}
              </StyledTab>
            ))}
          </StyledTabsScrollArea>
        </StyledTabsContainer>
        {showScrollButtons && (
          <>
            <StyledScrollButton
              onClick={() => handleScroll('left')}
              title="Scroll left"
            >
              <IconChevronLeft size={theme.icon.size.sm} />
            </StyledScrollButton>
            <StyledScrollButton
              onClick={() => handleScroll('right')}
              title="Scroll right"
            >
              <IconChevronRight size={theme.icon.size.sm} />
            </StyledScrollButton>
          </>
        )}
      </StyledBottomBar>

      {contextMenu && (
        <StyledContextMenu
          ref={contextMenuRef}
          x={contextMenu.x}
          y={contextMenu.y}
        >
          <MenuItem
            text="Rename"
            LeftIcon={IconPencil}
            onClick={handleRenameClick}
          />
          <MenuItem
            text="Delete"
            LeftIcon={IconTrash}
            onClick={handleDeleteClick}
            accent="danger"
          />
        </StyledContextMenu>
      )}
    </>
  );
};
