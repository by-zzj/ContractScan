package com.contractscan.domain.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.contractscan.domain.entity.Contract;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface ContractMapper extends BaseMapper<Contract> {
}
