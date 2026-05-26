package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.ClauseLibrary;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;

@Mapper
public interface ClauseLibraryMapper extends BaseMapper<ClauseLibrary> {

    @Select("SELECT * FROM clause_library WHERE workspace_id = #{workspaceId} "
            + "AND MATCH(title, content) AGAINST(#{query} IN NATURAL LANGUAGE MODE)")
    List<ClauseLibrary> searchFulltext(@Param("workspaceId") String workspaceId,
                                       @Param("query") String query);

    @Select("SELECT * FROM clause_library WHERE workspace_id = #{workspaceId}")
    List<ClauseLibrary> findByWorkspace(@Param("workspaceId") String workspaceId);
}
