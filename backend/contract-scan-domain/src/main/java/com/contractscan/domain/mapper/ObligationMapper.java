package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.Obligation;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface ObligationMapper extends BaseMapper<Obligation> {

    /** Find obligations with due dates within N days that have not been reminded today. */
    @Select("SELECT * FROM obligations WHERE status IN ('pending', 'in_progress') "
            + "AND due_date IS NOT NULL "
            + "AND due_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL #{days} DAY) "
            + "AND (last_reminded_at IS NULL OR DATE(last_reminded_at) < CURDATE())")
    List<Obligation> findUpcomingDue(@Param("days") int days);

    /** Count obligations by status for a workspace. */
    @Select("SELECT COUNT(*) FROM obligations WHERE workspace_id = #{workspaceId} AND status = #{status}")
    long countByWorkspaceAndStatus(@Param("workspaceId") String workspaceId, @Param("status") String status);
}
