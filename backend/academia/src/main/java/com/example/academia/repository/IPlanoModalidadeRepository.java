package com.example.academia.repository;

import com.example.academia.model.entity.PlanoModalidade;
import com.example.academia.model.entity.PlanoModalidadeId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface IPlanoModalidadeRepository extends JpaRepository<PlanoModalidade, PlanoModalidadeId> {

    @Query("select pm from PlanoModalidade pm join fetch pm.modalidade where pm.plano.id = :planoId")
    List<PlanoModalidade> findAllByPlanoId(@Param("planoId") Long planoId);

    @Query("select pm from PlanoModalidade pm join fetch pm.modalidade where pm.plano.id in :planoIds")
    List<PlanoModalidade> findAllByPlanoIdIn(@Param("planoIds") Collection<Long> planoIds);
}