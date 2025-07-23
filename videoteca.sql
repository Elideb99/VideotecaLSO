-- MySQL dump 10.13  Distrib 8.0.31, for Win64 (x86_64)
--
-- Host: localhost    Database: videoteca_db
-- ------------------------------------------------------
-- Server version	8.0.31

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `film`
--

DROP TABLE IF EXISTS `film`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `film` (
  `idfilm` int NOT NULL AUTO_INCREMENT,
  `titolo` varchar(100) NOT NULL,
  `genere` varchar(50) DEFAULT NULL,
  `regista` varchar(50) DEFAULT NULL,
  `copie_totali` int DEFAULT NULL,
  `copie_disponibili` int DEFAULT NULL,
  PRIMARY KEY (`idfilm`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `film`
--

LOCK TABLES `film` WRITE;
/*!40000 ALTER TABLE `film` DISABLE KEYS */;
INSERT INTO `film` VALUES (7,'passi dell amore','romantico','Sparks',4,1),(8,'dear john','romantico','Sparks',7,3),(9,'Tenet','sci-fi','Nolan',4,4),(10,'Interstellar','sci-fi','Nolan',4,4),(11,'La teoria del tutto','romantico','Marsh',6,2),(12,'Il padrino','thriller','Coppola',4,4);
/*!40000 ALTER TABLE `film` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `prestito`
--

DROP TABLE IF EXISTS `prestito`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `prestito` (
  `idprestito` int NOT NULL AUTO_INCREMENT,
  `utente_id` int NOT NULL,
  `film_id` int NOT NULL,
  `data_prestito` date DEFAULT NULL,
  `data_restituzione` date DEFAULT NULL,
  `restituito` tinyint DEFAULT NULL,
  PRIMARY KEY (`idprestito`),
  KEY `utenteid_idx` (`utente_id`),
  KEY `filmid_idx` (`film_id`),
  CONSTRAINT `filmid` FOREIGN KEY (`film_id`) REFERENCES `film` (`idfilm`),
  CONSTRAINT `utenteid` FOREIGN KEY (`utente_id`) REFERENCES `utente` (`idutente`)
) ENGINE=InnoDB AUTO_INCREMENT=118 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `prestito`
--

LOCK TABLES `prestito` WRITE;
/*!40000 ALTER TABLE `prestito` DISABLE KEYS */;
INSERT INTO `prestito` VALUES (91,2,9,'2025-05-12','2025-05-12',1),(92,2,12,'2025-07-09','2025-07-09',1),(93,2,12,'2025-07-07','2025-07-09',1),(94,2,11,'2025-07-09','2025-07-09',1),(95,2,9,'2025-07-09','2025-07-09',1),(96,2,12,'2025-07-09','2025-07-09',1),(97,2,8,'2025-07-09','2025-07-14',1),(98,2,9,'2025-07-09','2025-07-14',1),(99,2,12,'2025-07-09','2025-07-14',1),(100,2,9,'2025-07-14','2025-07-14',1),(101,2,10,'2025-07-14','2025-07-14',1),(102,2,12,'2025-07-14','2025-07-14',1),(103,2,11,'2025-07-14','2025-07-14',1),(104,2,10,'2025-07-14','2025-07-14',1),(105,2,9,'2025-07-14','2025-07-14',1),(106,2,7,'2025-07-14','2025-07-14',1),(107,1,7,'2025-07-14','2025-07-14',1),(108,2,9,'2025-07-14','2025-07-14',1),(109,2,11,'2025-07-14','2025-07-15',0),(110,2,11,'2025-07-14','2025-07-15',0),(111,2,12,'2025-07-15','2025-07-15',1),(112,2,10,'2025-07-15','2025-07-15',1),(113,2,12,'2025-07-15','2025-07-15',1),(114,2,10,'2025-07-15','2025-07-15',1),(115,2,9,'2025-07-15','2025-07-15',1),(116,2,12,'2025-07-15','2025-07-15',1),(117,2,8,'2025-07-16','2025-07-17',0);
/*!40000 ALTER TABLE `prestito` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `prestito_BEFORE_INSERT` BEFORE INSERT ON `prestito` FOR EACH ROW BEGIN
SET NEW.data_restituzione = DATE_ADD(NEW.data_prestito, INTERVAL 1 DAY);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `utente`
--

DROP TABLE IF EXISTS `utente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `utente` (
  `idutente` int NOT NULL AUTO_INCREMENT,
  `nome` varchar(50) NOT NULL,
  `cognome` varchar(45) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(100) NOT NULL,
  PRIMARY KEY (`idutente`),
  UNIQUE KEY `username_UNIQUE` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `utente`
--

LOCK TABLES `utente` WRITE;
/*!40000 ALTER TABLE `utente` DISABLE KEYS */;
INSERT INTO `utente` VALUES (1,'maria','capasso','mariac@gmail.com','123'),(2,'Elide','Bertolini','bertolinielide@gmail.com','elideb123'),(3,'Angela','Cummaro','angela@gmail.com','123');
/*!40000 ALTER TABLE `utente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'videoteca_db'
--

--
-- Dumping routines for database 'videoteca_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-07-21 10:53:24
